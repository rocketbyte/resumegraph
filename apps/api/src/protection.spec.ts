import { afterEach, vi } from 'vitest';
import {
  RateLimitedError,
  type RateLimiter,
  type RunRecord,
} from '@resumegraph/core';
import { createApp } from './app.js';
import {
  buildDeps,
  deployedMisconfiguration,
  localProductionAccess,
} from './composition.js';
import { makeRateLimit } from './metering/rate-limit.js';
import {
  createInMemoryRateLimiter,
  createInMemoryRunStore,
} from './dev/memory.js';
import {
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from './testing/fake-llm.js';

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

  it('stops unlimited work at a daily safety limit, before anything is drawn', async () => {
    vi.stubEnv('CVGS_LIMIT_COVER_LETTER_PER_HOUR', '1000');
    const runStore = createInMemoryRunStore();
    const run = await runStore.create({
      owner_id: 'user-1',
      resume_text: 'r',
      job_text: 'j',
    });
    await runStore.update(run.run_id, 'user-1', {
      job_spec: sampleJobSpec,
      answers: [],
    });
    const reserve = vi.fn(async () => null);
    const app = createApp(
      buildDeps({
        owner: () => 'user-1',
        runStore,
        rateLimiter: createInMemoryRateLimiter(),
        meter: { reserve, release: async () => undefined },
      }),
    );
    const letter = () =>
      app.request(`/runs/${run.run_id}/cover-letter`, { method: 'POST' });

    for (let i = 0; i < 40; i++) expect((await letter()).status).toBe(402);
    const refused = await letter();
    expect(refused.status).toBe(429);
    expect(await refused.json()).toEqual({ error: 'rate_limited' });
    expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(reserve).toHaveBeenCalledTimes(40);
  });

  it('gives the day its own count, and spends none of it on the hour’s refusals', async () => {
    vi.stubEnv('CVGS_LIMIT_SOURCE_ADD_PER_HOUR', '2');
    vi.stubEnv('CVGS_LIMIT_SOURCE_ADD_PER_DAY', '3');
    let now = Date.UTC(2026, 6, 15, 0, 0, 0);
    const limit = makeRateLimit(
      createInMemoryRateLimiter(() => new Date(now)),
      () => undefined,
    );
    const outcomes: boolean[] = [];
    const attempt = () =>
      limit('user-1', 'source_add').then(
        () => outcomes.push(true),
        () => outcomes.push(false),
      );
    // Midnight: both windows begin together. Two pass, the hour refuses two.
    for (let i = 0; i < 4; i++) await attempt();
    now += 60 * 60 * 1000;
    // One is left of the day's three.
    for (let i = 0; i < 2; i++) await attempt();
    expect(outcomes).toEqual([true, true, false, false, true, false]);
  });

  it.each([
    ['cover_letter', 40],
    ['translate', 25],
    ['source_add', 25],
    ['rewrite_again', 25],
    ['assessment_take', 10],
  ] as const)(
    'allows %s %i times a day, however spread',
    async (work, daily) => {
      let now = Date.UTC(2026, 6, 15, 0, 0, 0);
      const limit = makeRateLimit(
        createInMemoryRateLimiter(() => new Date(now)),
        () => undefined,
      );
      for (let i = 0; i < daily; i++) {
        await limit('user-1', work);
        now += 30 * 60 * 1000;
      }
      await expect(limit('user-1', work)).rejects.toBeInstanceOf(
        RateLimitedError,
      );
      now = Date.UTC(2026, 6, 16, 0, 0, 0);
      await limit('user-1', work);
    },
  );

  it.each(['/career-profile/sources', '/runs/import'])(
    'stops %s at the day’s career profile additions',
    async (path) => {
      vi.stubEnv('CVGS_LIMIT_SOURCE_ADD_PER_DAY', '1');
      const { app } = appFor({ rateLimiter: createInMemoryRateLimiter() });
      const add = () =>
        app.request(path, post(JSON.stringify({ resume_text: 'Ada' })));
      expect((await add()).status).not.toBe(429);
      expect((await add()).status).toBe(429);
    },
  );

  /** An app whose writer is counted, and runs in whatever state a test needs. */
  async function writing() {
    vi.stubEnv('CVGS_LIMIT_REWRITE_PER_HOUR', '1000');
    const runStore = createInMemoryRunStore();
    const write = vi.fn(async function* () {
      yield { type: 'delta' as const, text: 'x' };
    });
    const app = createApp({
      ...buildDeps({
        owner: () => 'user-1',
        runStore,
        rateLimiter: createInMemoryRateLimiter(),
      }),
      pipeline: { write } as never,
    });
    const run = async (patch: Partial<RunRecord>) => {
      const { run_id } = await runStore.create({
        owner_id: 'user-1',
        resume_text: 'r',
        job_text: 'j',
      });
      await runStore.update(run_id, 'user-1', {
        job_spec: sampleJobSpec,
        gap_report: sampleGapReport,
        ...patch,
      });
      return run_id;
    };
    const send = async (id: string) => {
      const res = await app.request(
        `/runs/${id}/answers`,
        post(JSON.stringify({ answers: [] })),
      );
      await res.text();
      return res;
    };
    return { runStore, write, run, send };
  }

  it('refuses the twenty-sixth rewrite of a day, and leaves the resume as it was', async () => {
    const { runStore, write, run, send } = await writing();
    const id = await run({ status: 'done', result: sampleTailored });
    const before = await runStore.get(id, 'user-1');

    for (let i = 0; i < 25; i++) expect((await send(id)).status).toBe(200);
    const refused = await send(id);
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(write).toHaveBeenCalledTimes(25);
    expect(await runStore.get(id, 'user-1')).toEqual(before);
  });

  it('never counts the first writing of a resume by the day', async () => {
    const { write, run, send } = await writing();
    for (let i = 0; i < 50; i++) {
      const id = await run({ status: 'awaiting_answers' });
      expect((await send(id)).status).toBe(200);
    }
    expect(write).toHaveBeenCalledTimes(50);
  });

  it('counts all but one of the same first answers sent at once', async () => {
    vi.stubEnv('CVGS_LIMIT_REWRITE_AGAIN_PER_DAY', '2');
    const { write, run, send } = await writing();
    const id = await run({ status: 'awaiting_answers' });
    const sent = await Promise.all(Array.from({ length: 6 }, () => send(id)));
    expect(sent.filter((r) => r.status === 200)).toHaveLength(3);
    expect(sent.filter((r) => r.status === 429)).toHaveLength(3);
    expect(write).toHaveBeenCalledTimes(3);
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
