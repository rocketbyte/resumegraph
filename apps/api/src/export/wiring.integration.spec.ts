import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, beforeAll } from 'vitest';
import {
  DEFAULT_TEMPLATE_ID,
  type RunStore,
  type UsageView,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createInMemoryFileStore } from '../dev/memory.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import { FakeLlm, sampleTailored } from '../testing/fake-llm.js';

/**
 * Is it actually connected?
 *
 * Every other test answers a narrower question. `export.spec.ts` drives the
 * route with a FAKE renderer, so it proves the gates and the cache but never
 * that a browser is reachable. `render.integration.spec.ts` drives the adapter
 * against a real browser, so it proves fidelity but never that the application
 * would ever call it.
 *
 * Neither would catch the wiring failing: the composition root not finding the
 * bundle on disk, `CVGS_RENDER_URL` never reaching the adapter, or the port
 * being left undefined so the route answers `503 export_unavailable` forever.
 * All three are silent — the app starts, every other route works, and export
 * simply says it is unavailable.
 *
 * So this builds the REAL dependency graph, with the real asset loader and the
 * real renderer, and asks the real route for a file.
 *
 *   docker run -d --rm -p 3001:3000 gotenberg/gotenberg:8-chromium
 *   CVGS_RENDER_IT=http://localhost:3001 nx run api:test -- --run wiring
 */

/*
 * Armed by its OWN variable, not by `CVGS_RENDER_URL`.
 *
 * That variable belongs in a developer's `.env` — it is how the local API finds
 * a renderer — so gating on it means this suite runs on every `nx test` and
 * FAILS whenever the container happens to be down, which is most of the time.
 * A test that needs a service running has to be asked for explicitly.
 *
 *   docker run -d --rm -p 3001:3000 gotenberg/gotenberg:8-chromium
 *   CVGS_RENDER_IT=http://localhost:3001 nx run api:test -- --run integration
 */
const RENDER_URL = process.env['CVGS_RENDER_IT'] ?? '';
const BUNDLE = join(
  __dirname,
  '../../node_modules/@resumekit/react/dist/export-bundle',
);

/**
 * Assert we are talking to a *Gotenberg*, not merely to something that answers.
 *
 * `/health` is a common path and this app serves one of its own, so pointing
 * `CVGS_RENDER_URL` at the API by mistake used to green-light the run and then
 * fail every test with a 404. Chromium reporting itself up is the cheapest
 * question only a Gotenberg can answer — and it is an assertion rather than a
 * skip condition, because a URL that was supplied deliberately and does not
 * work should say so, not quietly skip.
 */
async function assertGotenberg(): Promise<void> {
  const res = await fetch(`${RENDER_URL}/health`, {
    signal: AbortSignal.timeout(3000),
  });
  const body = (await res.json()) as {
    details?: { chromium?: { status?: string } };
  };
  if (body.details?.chromium?.status !== 'up') {
    throw new Error(
      `${RENDER_URL} is not a Gotenberg with Chromium up. ` +
        'Start one: docker run -d --rm -p 3001:3000 gotenberg/gotenberg:8-chromium',
    );
  }
}

/*
 * Synchronous on purpose: `describe.skipIf` needs a boolean now, and a
 * top-level `await` is not available in this project's module target.
 */
const enabled = Boolean(RENDER_URL) && existsSync(join(BUNDLE, 'bundle.js'));

/**
 * A finished run, optionally with distinct content.
 *
 * `headline` varies the resume because the cache is keyed on what determines
 * the BYTES — not on the run id. Two runs carrying an identical resume for the
 * same owner legitimately share one artifact, which is the design working; a
 * test that wants a fresh render therefore has to ask for a different document,
 * not merely a different run.
 */
async function finishedRun(
  store: RunStore,
  headline?: string,
  owner = 'dev-user',
) {
  const run = await store.create({
    owner_id: owner,
    resume_text: 'RESUME',
    job_text: 'JOB',
  });
  await store.update(run.run_id, owner, {
    status: 'done',
    result: sampleTailored,
    presentation: {
      template_id: DEFAULT_TEMPLATE_ID,
      edits: headline
        ? [{ kind: 'set', path: 'headline', value: headline }]
        : [],
      updated_at: new Date().toISOString(),
    },
  });
  return run.run_id;
}

describe.skipIf(!enabled)('the export is wired end to end', () => {
  let app: ReturnType<typeof createApp>;
  let store: RunStore;

  beforeAll(async () => {
    await assertGotenberg();
    /*
     * Point the REAL composition root at the local bundle and the local
     * browser. Everything else — the asset loader, the renderer construction,
     * the cache key, the file store — is production code, unmocked.
     */
    process.env['CVGS_EXPORT_ASSETS'] = BUNDLE;
    process.env['CVGS_RENDER_IMAGE_DIGEST'] = 'local';
    process.env['CVGS_STORE'] = 'memory';
    process.env['CVGS_AUTH'] = 'dev';

    store = createInMemoryRunStore();
    const metering = createTestMetering();
    app = createApp(
      buildDeps({
        llm: new FakeLlm([]),
        runStore: store,
        fileStore: createInMemoryFileStore(),
        routing: {
          writerModel: 'w',
          analystModel: 'a',
          extractorModel: 'e',
        },
        meter: metering.meter,
        // A plan that grants `template_export`; everything else is real.
        usageView: async (uid): Promise<UsageView> => ({
          ...(await metering.usageView(uid)),
          plan: 'pro' as const,
        }),
      }),
    );
  });

  it('builds a real renderer from the environment', () => {
    const deps = buildDeps({ llm: new FakeLlm([]) });
    expect(deps.documentRenderer).toBeDefined();
    // The version is a function of the bundle and the pinned engine, so it is
    // present and non-trivial the moment the wiring is right.
    expect(deps.rendererVersion).toMatch(/^b[0-9a-f]{16}\.e/);
  });

  it('returns a real PDF from POST /runs/:id/export', async () => {
    const runId = await finishedRun(store, 'End to end');

    const res = await app.request(`/runs/${runId}/export`, {
      method: 'POST',
      headers: { 'x-owner-id': 'dev-user' },
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('x-cvgs-render')).toBe('rendered');
    expect(res.headers.get('cache-control')).toBe('no-store');

    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe('%PDF-');
    // A real document, not an empty page: the blank-PDF failure had a body too.
    expect(bytes.byteLength).toBeGreaterThan(10_000);
  }, 90_000);

  it('serves the second request from the cache, with no browser', async () => {
    const runId = await finishedRun(store, 'Cache me');
    const headers = { 'x-owner-id': 'dev-user' };

    const first = await app.request(`/runs/${runId}/export`, {
      method: 'POST',
      headers,
    });
    const started = Date.now();
    const second = await app.request(`/runs/${runId}/export`, {
      method: 'POST',
      headers,
    });
    const cachedMs = Date.now() - started;

    expect(first.headers.get('x-cvgs-render')).toBe('rendered');
    expect(second.headers.get('x-cvgs-render')).toBe('cached');
    expect(new Uint8Array(await second.arrayBuffer()).byteLength).toBe(
      new Uint8Array(await first.arrayBuffer()).byteLength,
    );
    // Not a timing assertion so much as a proof no browser ran.
    expect(cachedMs).toBeLessThan(1000);
  }, 90_000);

  /*
   * The property the test above tripped over, stated deliberately: the artifact
   * belongs to the DOCUMENT, not to the run that produced it.
   */
  it('shares one artifact between two runs of the same document', async () => {
    const headers = { 'x-owner-id': 'dev-user' };
    const a = await finishedRun(store, 'Shared');
    const b = await finishedRun(store, 'Shared');

    const first = await app.request(`/runs/${a}/export`, {
      method: 'POST',
      headers,
    });
    const second = await app.request(`/runs/${b}/export`, {
      method: 'POST',
      headers,
    });

    expect(first.headers.get('x-cvgs-render')).toBe('rendered');
    expect(second.headers.get('x-cvgs-render')).toBe('cached');
  }, 90_000);
});
