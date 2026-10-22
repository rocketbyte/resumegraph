import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import {
  ModelBusyError,
  RunSummaryPageSchema,
  type LlmPort,
  type RunSummary,
} from '@resumegraph/core';
import { createApp } from './app.js';
import { buildDeps, deployedMisconfiguration } from './composition.js';
import { requiringVerifiedEmail, type CallerIdentity } from './auth.js';
import type { AppCheckConfig } from './app-check.js';
import { createInMemoryRunStore } from './testing/in-memory-run-store.js';
import { createTestMetering } from './testing/in-memory-meter.js';
import { sampleGapReport, sampleJobSpec } from './dev/samples.js';
import { createLoadTestLlm } from './dev/load-test-llm.js';

/** A model that answers from a script: a value, or an error to throw. */
function scripted(steps: unknown[]): LlmPort {
  const queue = [...steps];
  return {
    async structured(schema) {
      const next = queue.shift();
      if (next instanceof Error) throw next;
      return {
        value: schema.parse(next),
        usage: { inputTokens: 1, outputTokens: 1 },
      };
    },
  };
}

function appWith(llm: LlmPort, extra: Parameters<typeof buildDeps>[0] = {}) {
  const runStore = createInMemoryRunStore();
  const metering = createTestMetering();
  const app = createApp(
    buildDeps({
      llm,
      runStore,
      meter: metering.meter,
      usageView: metering.usageView,
      owner: () => 'user-1',
      ...extra,
    }),
  );
  return { app, runStore, metering };
}

const post = (app: Hono, path: string, body: unknown) =>
  app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('a saturated model provider is reported as busy', () => {
  it('answers an analysis with 503 model_busy, keeps the run, and refunds', async () => {
    const { app, metering } = appWith(scripted([new ModelBusyError(529)]));

    const res = await post(app, '/runs', { resume_text: 'R', job_text: 'J' });

    expect(res.status).toBe(503);
    expect(res.headers.get('retry-after')).toBe('30');
    const body = (await res.json()) as { error: string; run_id?: string };
    expect(body.error).toBe('model_busy');
    expect(body.run_id).toBeTruthy();
    expect((await metering.usageView('user-1')).used).toBe(0);
  });

  it('ends a rewrite stream with a model_busy error event', async () => {
    const { app } = appWith(
      scripted([sampleJobSpec, sampleGapReport, new ModelBusyError(429)]),
    );
    const created = (await (
      await post(app, '/runs', { resume_text: 'R', job_text: 'J' })
    ).json()) as { run_id: string };

    const res = await post(app, `/runs/${created.run_id}/answers`, {
      answers: [],
    });
    const text = await res.text();

    expect(text).toMatch(/event: error\ndata: model_busy/);
  });
});

describe('GET /runs pages', () => {
  it('pages newest first and keeps the unpaged array', async () => {
    const { app, runStore } = appWith(scripted([]));
    for (const text of ['a', 'b', 'c']) {
      await runStore.create({ owner_id: 'user-1', resume_text: text });
    }

    const all = (await (await app.request('/runs')).json()) as RunSummary[];
    expect(Array.isArray(all)).toBe(true);
    expect(all).toHaveLength(3);

    const first = RunSummaryPageSchema.parse(
      await (await app.request('/runs?limit=2')).json(),
    );
    expect(first.items.map((r) => r.run_id)).toEqual(
      all.slice(0, 2).map((r) => r.run_id),
    );
    expect(first.next_cursor).toBeTruthy();

    const second = RunSummaryPageSchema.parse(
      await (
        await app.request(`/runs?limit=2&cursor=${first.next_cursor}`)
      ).json(),
    );
    expect(second.items.map((r) => r.run_id)).toEqual([all[2]?.run_id]);
    expect(second.next_cursor).toBeUndefined();
  });

  it('refuses a limit outside 1–100', async () => {
    const { app } = appWith(scripted([]));
    expect((await app.request('/runs?limit=0')).status).toBe(400);
    expect((await app.request('/runs?limit=101')).status).toBe(400);
  });
});

describe('App Check', () => {
  const config = (mode: AppCheckConfig['mode']): AppCheckConfig => ({
    mode,
    verify: async (token) => token === 'good',
  });

  it('refuses a request without a token when enforced', async () => {
    const { app } = appWith(scripted([]), { appCheck: config('enforce') });
    const res = await app.request('/runs');
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'app_check_failed' });
  });

  it('serves a valid token when enforced', async () => {
    const { app } = appWith(scripted([]), { appCheck: config('enforce') });
    const res = await app.request('/runs', {
      headers: { 'x-firebase-appcheck': 'good' },
    });
    expect(res.status).toBe(200);
  });

  it('only logs when monitoring', async () => {
    const { app } = appWith(scripted([]), { appCheck: config('monitor') });
    expect((await app.request('/runs')).status).toBe(200);
  });

  it('exempts the public template catalog, which the deploy smoke-tests', async () => {
    const { app } = appWith(scripted([]), { appCheck: config('enforce') });
    expect((await app.request('/templates')).status).toBe(200);
  });

  it('exempts the health check', async () => {
    const { app } = appWith(scripted([]), { appCheck: config('enforce') });
    expect((await app.request('/health')).status).toBe(200);
  });
});

describe('verified email', () => {
  const on = { CVGS_REQUIRE_VERIFIED_EMAIL: '1' } as NodeJS.ProcessEnv;
  const unverified: CallerIdentity = {
    uid: 'u',
    email_verified: false,
    sign_in_provider: 'password',
  };

  function gated(caller: CallerIdentity, env = on) {
    const identity = requiringVerifiedEmail(() => caller, env);
    const app = new Hono();
    app.all('*', async (c) => c.json(await identity(c)));
    app.onError((err, c) => c.json({ error: err.name }, 403));
    return app;
  }

  it('refuses an unverified password account’s writes', async () => {
    const res = await gated(unverified).request('/runs', { method: 'POST' });
    expect(res.status).toBe(403);
  });

  it('serves its reads, and lets it change language or leave', async () => {
    const app = gated(unverified);
    expect((await app.request('/runs')).status).toBe(200);
    expect((await app.request('/me', { method: 'PATCH' })).status).toBe(200);
    expect((await app.request('/me', { method: 'DELETE' })).status).toBe(200);
  });

  it('leaves Google accounts and a switched-off gate alone', async () => {
    const google = { ...unverified, sign_in_provider: 'google.com' };
    expect(
      (await gated(google).request('/runs', { method: 'POST' })).status,
    ).toBe(200);
    expect(
      (await gated(unverified, {}).request('/runs', { method: 'POST' })).status,
    ).toBe(200);
  });
});

describe('load testing', () => {
  it('completes a run on the fake model', async () => {
    const { app } = appWith(createLoadTestLlm({ latencyMs: 0 }));
    const created = await post(app, '/runs', {
      // The canned résumé's employer, so the writer's grounding check passes.
      resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
      job_text: 'J',
    });
    expect(created.status).toBe(200);
    const { run_id } = (await created.json()) as { run_id: string };

    const written = await (
      await post(app, `/runs/${run_id}/answers`, { answers: [] })
    ).text();
    expect(written).toMatch(/event: result/);
  });

  it('is refused in a deployed runtime unless both switches are set', () => {
    const deployed = { K_SERVICE: 'api' };
    expect(deployedMisconfiguration({ ...deployed, CVGS_LLM: 'fake' })).toMatch(
      /CVGS_LLM=fake/,
    );
    expect(
      deployedMisconfiguration({ ...deployed, CVGS_LOAD_TEST: '1' }),
    ).toMatch(/CVGS_LOAD_TEST=1/);
    expect(
      deployedMisconfiguration({
        ...deployed,
        CVGS_LLM: 'fake',
        CVGS_LOAD_TEST: '1',
      }),
    ).toBeNull();
  });
});
