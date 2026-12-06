import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import { FakeLlm, sampleTailored } from '../testing/fake-llm.js';
import {
  DEFAULT_TEMPLATE_ID,
  type ResumePresentation,
  type RunStore,
  type RunView,
  type UsageMeter,
  type UsageView,
} from '@resumegraph/core';

/**
 * `PUT /runs/:id/presentation` — how the owner chose to present a finished run
 * (`resume-template-editor`, #29).
 *
 * The two properties worth defending here are that this endpoint costs nothing
 * (no model call, no quota) and that it cannot damage the grounding record: the
 * writer's `resume_object` is never what gets written.
 */

const routing = {
  writerModel: 'writer-x',
  analystModel: 'analyst-x',
  extractorModel: 'extractor-x',
};

const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

function appWith(
  opts: { runStore?: RunStore; meter?: UsageMeter; owner?: string } = {},
) {
  const llm = new FakeLlm([]);
  const runStore = opts.runStore ?? createInMemoryRunStore();
  const metering = createTestMetering();
  const meter = opts.meter ?? metering.meter;
  const usageView = async (uid: string): Promise<UsageView> =>
    metering.usageView(uid);
  const app = createApp(
    buildDeps({
      llm,
      runStore,
      routing,
      meter,
      usageView,
      owner: () => opts.owner ?? 'user-1',
    }),
  );
  return { app, llm, runStore, usageView };
}

/** A run in the state the designer needs: finished, with a tailored resume. */
async function finishedRun(store: RunStore, owner = 'user-1') {
  const run = await store.create({
    owner_id: owner,
    resume_text: 'RESUME',
    job_text: 'JOB',
  });
  await store.update(run.run_id, owner, {
    status: 'done',
    result: sampleTailored,
  });
  return run.run_id;
}

async function put(
  app: ReturnType<typeof createApp>,
  runId: string,
  body: unknown,
): Promise<Response> {
  return await app.request(`/runs/${runId}/presentation`, {
    method: 'PUT',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });
}

/*
 * Sent WITHOUT `kind`, deliberately — that is the shape every client wrote
 * before structural operations existed, and it must keep being accepted. The
 * schema injects the discriminant on parse, so what comes back carries it.
 */
const overlay = {
  template_id: DEFAULT_TEMPLATE_ID,
  edits: [{ path: 'headline', value: 'Site Reliability Engineer' }],
} satisfies { template_id: string; edits: { path: string; value: string }[] };

/** The same overlay as the API stores it: a replacement, said explicitly. */
const storedOverlay = [
  {
    kind: 'set' as const,
    path: 'headline',
    value: 'Site Reliability Engineer',
  },
];

describe('PUT /runs/:id/presentation', () => {
  it('stores a presentation and returns it to its owner', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const runId = await finishedRun(store);

    const res = await put(app, runId, overlay);
    expect(res.status).toBe(200);
    const stored = await jsonOf<ResumePresentation>(res);
    expect(stored.template_id).toBe(DEFAULT_TEMPLATE_ID);
    expect(stored.edits).toEqual(storedOverlay);
    expect(stored.updated_at).toBeTruthy();

    const view = await jsonOf<RunView>(await app.request(`/runs/${runId}`));
    expect(view.presentation?.edits).toEqual(storedOverlay);
  });

  it('defaults an omitted overlay to no edits', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const runId = await finishedRun(store);

    const stored = await jsonOf<ResumePresentation>(
      await put(app, runId, { template_id: DEFAULT_TEMPLATE_ID }),
    );
    expect(stored.edits).toEqual([]);
  });

  it('stores the language the document prints in, and refuses one it cannot', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const runId = await finishedRun(store);

    const stored = await jsonOf<ResumePresentation>(
      await put(app, runId, {
        template_id: DEFAULT_TEMPLATE_ID,
        language: 'es',
      }),
    );
    expect(stored.language).toBe('es');

    const refused = await put(app, runId, {
      template_id: DEFAULT_TEMPLATE_ID,
      language: 'xx',
    });
    expect(refused.status).toBe(400);
  });

  it('stores a photo held in the document, and refuses one it would have to fetch', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const runId = await finishedRun(store);
    const photo = 'data:image/webp;base64,UklGRhIAAABXRUJQ';

    const stored = await jsonOf<ResumePresentation>(
      await put(app, runId, { template_id: DEFAULT_TEMPLATE_ID, photo }),
    );
    expect(stored.photo).toBe(photo);

    /* The PDF renderer would request an address on the server's network. */
    for (const refused of [
      'http://169.254.169.254/latest/meta-data',
      'https://tracker.example/pixel.png',
      `data:image/webp;base64,${'A'.repeat(300_000)}`,
    ]) {
      const res = await put(app, runId, {
        template_id: DEFAULT_TEMPLATE_ID,
        photo: refused,
      });
      expect(res.status).toBe(400);
    }
    const record = await store.get(runId, 'user-1');
    expect(record?.presentation?.photo).toBe(photo);
  });

  it('omits the presentation for a run nobody has designed', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const runId = await finishedRun(store);

    const view = await jsonOf<RunView>(await app.request(`/runs/${runId}`));
    expect(view.presentation).toBeUndefined();
  });

  it('leaves the writer’s resume object exactly as produced', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const runId = await finishedRun(store);

    await put(app, runId, {
      template_id: DEFAULT_TEMPLATE_ID,
      edits: [{ path: 'name', value: 'Someone Else' }],
    });

    const record = await store.get(runId, 'user-1');
    expect(record?.result?.resume_object).toEqual(sampleTailored.resume_object);
  });

  it('replaces rather than accumulates on a second store', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const runId = await finishedRun(store);

    await put(app, runId, overlay);
    // The candidate restored the writer's wording and edited something else.
    await put(app, runId, {
      template_id: DEFAULT_TEMPLATE_ID,
      edits: [{ path: 'summary', value: 'Reliability engineer.' }],
    });

    const record = await store.get(runId, 'user-1');
    expect(record?.presentation?.edits).toEqual([
      { kind: 'set', path: 'summary', value: 'Reliability engineer.' },
    ]);
  });

  it('is not found for another owner, and writes nothing', async () => {
    const store = createInMemoryRunStore();
    const runId = await finishedRun(store, 'user-1');
    const { app } = appWith({ runStore: store, owner: 'someone-else' });

    expect((await put(app, runId, overlay)).status).toBe(404);
    expect((await store.get(runId, 'user-1'))?.presentation).toBeUndefined();
  });

  it('is not found for a run that has produced no resume', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const run = await store.create({
      owner_id: 'user-1',
      resume_text: 'RESUME',
      job_text: 'JOB',
    });

    expect((await put(app, run.run_id, overlay)).status).toBe(404);
  });

  it('rejects a template that is not in the catalog', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const runId = await finishedRun(store);

    const res = await put(app, runId, {
      template_id: 'moderne',
      edits: [],
    });
    expect(res.status).toBe(400);
    expect((await store.get(runId, 'user-1'))?.presentation).toBeUndefined();
  });

  it('rejects a malformed field path', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const runId = await finishedRun(store);

    const res = await put(app, runId, {
      template_id: DEFAULT_TEMPLATE_ID,
      edits: [{ path: 'experience..bullets', value: ['x'] }],
    });
    expect(res.status).toBe(400);
    expect((await store.get(runId, 'user-1'))?.presentation).toBeUndefined();
  });

  it('rejects an edit that would break the resume schema', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith({ runStore: store });
    const runId = await finishedRun(store);

    const res = await put(app, runId, {
      template_id: DEFAULT_TEMPLATE_ID,
      edits: [{ path: 'name', value: '' }],
    });
    expect(res.status).toBe(400);
    expect((await store.get(runId, 'user-1'))?.presentation).toBeUndefined();
  });

  it('costs no model call and no quota', async () => {
    const store = createInMemoryRunStore();
    const { app, llm, usageView } = appWith({ runStore: store });
    const runId = await finishedRun(store);

    const before = await usageView('user-1');
    await put(app, runId, overlay);
    const after = await usageView('user-1');

    expect(llm.calls).toHaveLength(0);
    expect(after.remaining).toBe(before.remaining);
    expect(after.used).toBe(before.used);
    expect(after.credits).toBe(before.credits);
  });
});
