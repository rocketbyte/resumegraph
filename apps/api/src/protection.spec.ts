import { afterEach, vi } from 'vitest';
import type { RateLimiter } from '@resumegraph/core';
import { createApp } from './app.js';
import {
  buildDeps,
  deployedMisconfiguration,
  localProductionAccess,
} from './composition.js';
import { makeRateLimit } from './metering/rate-limit.js';
import { createInMemoryRateLimiter } from './dev/memory.js';

const MB = 1024 * 1024;

function appFor(opts: { owner?: string; rateLimiter?: RateLimiter } = {}) {
  let owner = opts.owner ?? 'user-1';
  const app = createApp(
    buildDeps({
      owner: () => owner,
      ...(opts.rateLimiter ? { rateLimiter: opts.rateLimiter } : {}),
    }),
  );
  return { app, as: (uid: string) => (owner = uid) };
}

const post = (body: string) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body,
});

afterEach(() => vi.unstubAllEnvs());

describe('request bodies are bounded before they are read', () => {
  it('refuses an oversized upload', async () => {
    const { app } = appFor();
    const res = await app.request('/intake/resume', post('x'.repeat(8 * MB)));
    expect(res.status).toBe(413);
  });

  it('allows an upload-sized body on an upload route', async () => {
    const { app } = appFor();
    const res = await app.request('/intake/resume', post('x'.repeat(2 * MB)));
    // Past the limit, so the handler ran and refused the (invalid) JSON itself.
    expect(res.status).toBe(400);
  });

  it('gives every other route a small limit', async () => {
    const { app } = appFor();
    const res = await app.request('/me', {
      ...post(JSON.stringify({ name: 'x'.repeat(2 * MB) })),
      method: 'PATCH',
    });
    expect(res.status).toBe(413);
  });
});

describe('responses carry security headers', () => {
  it('hardens a JSON response', async () => {
    const { app } = appFor();
    const res = await app.request('/health');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
    expect(res.headers.get('strict-transport-security')).toBeTruthy();
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});

describe('the health check names its release', () => {
  it('reports the release CI deployed', async () => {
    vi.stubEnv('CVGS_VERSION', 'v2026.10.13.1');
    const res = await appFor().app.request('/health');
    expect(await res.json()).toEqual({
      status: 'ok',
      service: 'cvgs-api',
      release: 'v2026.10.13.1',
    });
  });

  it('is unchanged where no release is set', async () => {
    vi.stubEnv('CVGS_VERSION', '');
    const res = await appFor().app.request('/health');
    expect(await res.json()).toEqual({ status: 'ok', service: 'cvgs-api' });
  });
});

describe('costly unmetered work is rate limited per account', () => {
  it('refuses the request over the limit with Retry-After', async () => {
    vi.stubEnv('CVGS_LIMIT_REWRITE_PER_HOUR', '2');
    const { app } = appFor();
    const rewrite = () =>
      app.request(
        '/runs/missing/answers',
        post(JSON.stringify({ answers: [] })),
      );

    expect((await rewrite()).status).toBe(404);
    expect((await rewrite()).status).toBe(404);
    const refused = await rewrite();
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('counts each account separately', async () => {
    vi.stubEnv('CVGS_LIMIT_REWRITE_PER_HOUR', '1');
    const { app, as } = appFor({ rateLimiter: createInMemoryRateLimiter() });
    const rewrite = () =>
      app.request(
        '/runs/missing/answers',
        post(JSON.stringify({ answers: [] })),
      );

    await rewrite();
    expect((await rewrite()).status).toBe(429);
    as('user-2');
    expect((await rewrite()).status).toBe(404);
  });

  it('fails open, and reports, when the counter cannot be reached', async () => {
    const reported: unknown[] = [];
    const limit = makeRateLimit(
      {
        hit: () => Promise.reject(new Error('unavailable')),
        forget: async () => 0,
      },
      (error) => reported.push(error),
    );
    await expect(limit('user-1', 'export')).resolves.toBeUndefined();
    expect(reported).toHaveLength(1);
  });
});

describe('a local server never touches production data', () => {
  it('refuses the production project, and an unnamed one', () => {
    expect(
      localProductionAccess({ GOOGLE_CLOUD_PROJECT: 'resume-graph-stack' }),
    ).toMatch(/production project/);
    expect(localProductionAccess({})).toMatch(/GOOGLE_CLOUD_PROJECT/);
  });

  it('allows memory, the emulators, staging and the deployed runtime', () => {
    expect(
      localProductionAccess({
        GOOGLE_CLOUD_PROJECT: 'resume-graph-stack',
        CVGS_STORE: 'memory',
      }),
    ).toBeNull();
    expect(
      localProductionAccess({ FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' }),
    ).toBeNull();
    expect(
      localProductionAccess({
        GOOGLE_CLOUD_PROJECT: 'resume-graph-stack-staging',
      }),
    ).toBeNull();
    expect(
      localProductionAccess({
        K_SERVICE: 'api',
        GOOGLE_CLOUD_PROJECT: 'resume-graph-stack',
      }),
    ).toBeNull();
  });
});

describe('dev settings are refused in a deployed runtime', () => {
  it('names the setting only when deployed', () => {
    expect(deployedMisconfiguration({ CVGS_AUTH: 'dev' })).toBeNull();
    expect(
      deployedMisconfiguration({ K_SERVICE: 'api', CVGS_AUTH: 'dev' }),
    ).toMatch(/CVGS_AUTH/);
    expect(
      deployedMisconfiguration({
        FUNCTION_TARGET: 'api',
        CVGS_STORE: 'memory',
      }),
    ).toMatch(/CVGS_STORE/);
    expect(deployedMisconfiguration({ K_SERVICE: 'api' })).toBeNull();
  });

  it('answers 503 instead of trusting a header', async () => {
    vi.stubEnv('K_SERVICE', 'api');
    vi.stubEnv('CVGS_AUTH', 'dev');
    const app = createApp(buildDeps());
    const res = await app.request('/runs', {
      headers: { 'x-owner-id': 'someone-else' },
    });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'service_unavailable' });
  });
});
