import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import {
  createInMemoryCoverLetterStore,
  createInMemoryFileStore,
} from '../dev/memory.js';
import { FakeLlm, sampleTailored } from '../testing/fake-llm.js';
import { createInMemoryFileStore as createTestFileStore } from '../testing/in-memory-file-store.js';
import {
  BRAND_WATERMARK,
  DEFAULT_TEMPLATE_ID,
  letterDate,
  type CoverLetterStore,
  type DocumentRenderer,
  type ResumeFileStore,
  type ReservationSource,
  type RunStore,
  type UsageView,
} from '@resumegraph/core';

/**
 * `POST /runs/:id/export` — the resume as a file.
 *
 * What is defended here is the gate, not the typography: who may reach the
 * renderer, what a failure leaves behind, and that a document already rendered
 * is never rendered twice. The document itself is checked in `document.spec.ts`,
 * which can assert properties of the HTML without a browser.
 */

const routing = {
  writerModel: 'writer-x',
  analystModel: 'analyst-x',
  extractorModel: 'extractor-x',
};

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]); // "%PDF-"

function fakeRenderer(pdf = PDF) {
  const render = vi.fn(async () => ({ pdf, renderer_version: 'v-test' }));
  return { render } satisfies DocumentRenderer & { render: typeof render };
}

function appWith(
  opts: {
    runStore?: RunStore;
    fileStore?: ResumeFileStore;
    coverLetterStore?: CoverLetterStore;
    renderer?: DocumentRenderer;
    plan?: UsageView['plan'];
    owner?: string;
  } = {},
) {
  const metering = createTestMetering();
  const usageView = async (uid: string): Promise<UsageView> => {
    const view = await metering.usageView(uid);
    return opts.plan ? { ...view, plan: opts.plan } : view;
  };
  const app = createApp(
    buildDeps({
      llm: new FakeLlm([]),
      runStore: opts.runStore ?? createInMemoryRunStore(),
      fileStore: opts.fileStore ?? createInMemoryFileStore(),
      coverLetterStore: opts.coverLetterStore,
      routing,
      meter: metering.meter,
      usageView,
      owner: () => opts.owner ?? 'user-1',
      documentRenderer: opts.renderer,
      rendererVersion: 'v-test',
    }),
  );
  return app;
}

async function finishedRun(
  store: RunStore,
  owner = 'user-1',
  fundedBy: ReservationSource = 'grant',
) {
  const run = await store.create({
    owner_id: owner,
    resume_text: 'RESUME',
    job_text: 'JOB',
    funded_by: fundedBy,
  });
  await store.update(run.run_id, owner, {
    status: 'done',
    result: sampleTailored,
    presentation: {
      template_id: DEFAULT_TEMPLATE_ID,
      edits: [],
      updated_at: new Date().toISOString(),
    },
  });
  return run.run_id;
}

const post = (app: ReturnType<typeof createApp>, runId: string) =>
  app.request(`/runs/${runId}/export`, { method: 'POST' });

describe('POST /runs/:id/export', () => {
  it('returns the rendered PDF to an entitled owner', async () => {
    const store = createInMemoryRunStore();
    const renderer = fakeRenderer();
    const app = appWith({ runStore: store, renderer, plan: 'pro' });

    const res = await post(app, await finishedRun(store));

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('x-cvgs-render')).toBe('rendered');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(PDF);
    expect(renderer.render).toHaveBeenCalledOnce();
  });

  /*
   * The file is the product on every plan; a clean one is what a plan sells
   * (#169). The mark comes from the plan on the server, so nothing the client
   * stored — its own watermark, or none — can take it off.
   */
  it('gives a free owner the file, marked by the server, and a paid owner a clean one', async () => {
    const store = createInMemoryRunStore();
    const renderer = fakeRenderer();
    const runId = await finishedRun(store);

    const free = await post(
      appWith({ runStore: store, renderer, plan: 'free' }),
      runId,
    );
    expect(free.status).toBe(200);
    expect(free.headers.get('content-type')).toBe('application/pdf');
    expect(renderer.render).toHaveBeenLastCalledWith(
      expect.objectContaining({ watermarks: [BRAND_WATERMARK] }),
    );

    await post(appWith({ runStore: store, renderer, plan: 'pro' }), runId);
    expect(renderer.render).toHaveBeenLastCalledWith(
      expect.objectContaining({ watermarks: [] }),
    );
  });

  /* What paid for the resume counts too: a credit bought it a clean file. */
  it('gives a free owner a clean file for a resume paid for with a credit', async () => {
    const store = createInMemoryRunStore();
    const renderer = fakeRenderer();
    const runId = await finishedRun(store, 'user-1', 'credit');

    await post(appWith({ runStore: store, renderer, plan: 'free' }), runId);
    expect(renderer.render).toHaveBeenLastCalledWith(
      expect.objectContaining({ watermarks: [] }),
    );
  });

  it('never serves an upgraded account the watermarked file from cache', async () => {
    const store = createInMemoryRunStore();
    const fileStore = createInMemoryFileStore();
    const renderer = fakeRenderer();
    const runId = await finishedRun(store);

    await post(
      appWith({ runStore: store, fileStore, renderer, plan: 'free' }),
      runId,
    );
    const upgraded = await post(
      appWith({ runStore: store, fileStore, renderer, plan: 'pro' }),
      runId,
    );

    expect(upgraded.headers.get('x-cvgs-render')).toBe('rendered');
    expect(renderer.render).toHaveBeenCalledTimes(2);
    expect(renderer.render).toHaveBeenLastCalledWith(
      expect.objectContaining({ watermarks: [] }),
    );
  });

  it('does not export another account’s run, and says only "not found"', async () => {
    const store = createInMemoryRunStore();
    const renderer = fakeRenderer();
    const runId = await finishedRun(store, 'someone-else');
    const app = appWith({ runStore: store, renderer, plan: 'pro' });

    const res = await post(app, runId);

    expect(res.status).toBe(404);
    expect(renderer.render).not.toHaveBeenCalled();
  });

  it('refuses a run with no tailored resume', async () => {
    const store = createInMemoryRunStore();
    const renderer = fakeRenderer();
    const run = await store.create({
      owner_id: 'user-1',
      resume_text: 'R',
      job_text: 'J',
    });
    const app = appWith({ runStore: store, renderer, plan: 'pro' });

    expect((await post(app, run.run_id)).status).toBe(404);
    expect(renderer.render).not.toHaveBeenCalled();
  });

  it('reports itself unavailable when no renderer is configured', async () => {
    /*
     * Stubbed, not assumed absent.
     *
     * `buildDeps` builds a real renderer whenever `CVGS_RENDER_URL` is set, and
     * a developer with a local Gotenberg has it set in their `.env` — so this
     * test passed on CI and failed on their machine, asserting a 503 while the
     * export cheerfully returned a PDF. A unit test must not read the ambient
     * environment to decide what it is testing.
     */
    vi.stubEnv('CVGS_RENDER_URL', '');
    const store = createInMemoryRunStore();
    const app = appWith({ runStore: store, plan: 'pro' });

    const res = await post(app, await finishedRun(store));

    expect(res.status).toBe(503);
    expect((await res.json()) as { error: string }).toEqual({
      error: 'export_unavailable',
    });
    vi.unstubAllEnvs();
  });

  it('serves a second export of an unchanged resume without rendering', async () => {
    const store = createInMemoryRunStore();
    const renderer = fakeRenderer();
    const app = appWith({ runStore: store, renderer, plan: 'pro' });
    const runId = await finishedRun(store);

    expect((await post(app, runId)).status).toBe(200);
    const second = await post(app, runId);

    expect(second.status).toBe(200);
    expect(second.headers.get('x-cvgs-render')).toBe('cached');
    expect(new Uint8Array(await second.arrayBuffer())).toEqual(PDF);
    expect(renderer.render).toHaveBeenCalledOnce();
  });

  it('renders again once the resume changes', async () => {
    const store = createInMemoryRunStore();
    const renderer = fakeRenderer();
    const app = appWith({ runStore: store, renderer, plan: 'pro' });
    const runId = await finishedRun(store);

    await post(app, runId);
    await store.update(runId, 'user-1', {
      presentation: {
        template_id: DEFAULT_TEMPLATE_ID,
        edits: [{ kind: 'set', path: 'headline', value: 'Changed' }],
        updated_at: new Date().toISOString(),
      },
    });
    await post(app, runId);

    expect(renderer.render).toHaveBeenCalledTimes(2);
  });

  it('renders again once the document’s language changes', async () => {
    const store = createInMemoryRunStore();
    const renderer = fakeRenderer();
    const app = appWith({ runStore: store, renderer, plan: 'pro' });
    const runId = await finishedRun(store);
    const designed = (language?: 'es') => ({
      presentation: {
        template_id: DEFAULT_TEMPLATE_ID,
        edits: [],
        language,
        updated_at: new Date().toISOString(),
      },
    });

    await store.update(runId, 'user-1', designed());
    await post(app, runId);
    await store.update(runId, 'user-1', designed('es'));
    await post(app, runId);

    expect(renderer.render).toHaveBeenCalledTimes(2);
  });

  /*
   * A cold instance and a transient restart both clear on the next attempt. One
   * retry distinguishes them from a document that genuinely cannot be drawn,
   * without holding an instance for as long as a candidate keeps clicking.
   */
  it('retries once, then succeeds', async () => {
    const store = createInMemoryRunStore();
    const render = vi
      .fn<DocumentRenderer['render']>()
      .mockRejectedValueOnce(new Error('cold'))
      .mockResolvedValueOnce({ pdf: PDF, renderer_version: 'v-test' });
    const app = appWith({ runStore: store, renderer: { render }, plan: 'pro' });

    expect((await post(app, await finishedRun(store))).status).toBe(200);
    expect(render).toHaveBeenCalledTimes(2);
  });

  it('fails visibly and stores nothing when a render cannot be produced', async () => {
    const store = createInMemoryRunStore();
    const files = createTestFileStore();
    const render = vi
      .fn<DocumentRenderer['render']>()
      .mockRejectedValue(new Error('boom'));
    const app = appWith({
      runStore: store,
      fileStore: files,
      renderer: { render },
      plan: 'pro',
    });
    const runId = await finishedRun(store);

    const res = await post(app, runId);

    expect(res.status).toBe(502);
    expect(render).toHaveBeenCalledTimes(2);
    // Nothing partial left behind for a later request to mistake for a result.
    expect(files.keys()).toHaveLength(0);
    // And the run itself is untouched.
    expect((await store.get(runId, 'user-1'))?.result).toEqual(sampleTailored);
  });

  it('consumes no allowance and makes no model call', async () => {
    const store = createInMemoryRunStore();
    const metering = createTestMetering();
    const llm = new FakeLlm([]);
    const app = createApp(
      buildDeps({
        llm,
        runStore: store,
        fileStore: createInMemoryFileStore(),
        routing,
        meter: metering.meter,
        usageView: async (uid) => ({
          ...(await metering.usageView(uid)),
          plan: 'pro' as const,
        }),
        owner: () => 'user-1',
        documentRenderer: fakeRenderer(),
        rendererVersion: 'v-test',
      }),
    );
    const runId = await finishedRun(store);
    const before = await metering.usageView('user-1');

    expect((await post(app, runId)).status).toBe(200);

    const after = await metering.usageView('user-1');
    expect(after.remaining).toBe(before.remaining);
  });
});

describe('POST /cover-letters/:id/export', () => {
  const letter = {
    greeting: 'Dear Hiring Team,',
    paragraphs: ['I build platforms.'],
    closing: 'Sincerely,',
    signature: 'Ada Lovelace',
    still_missing: [],
  };

  async function savedLetter(store: CoverLetterStore, owner = 'user-1') {
    const view = await store.save({ owner_id: owner, letter });
    return view;
  }

  const postLetter = (app: ReturnType<typeof createApp>, id: string) =>
    app.request(`/cover-letters/${id}/export`, { method: 'POST' });

  it('renders the letter with its printed date line, once', async () => {
    const letters = createInMemoryCoverLetterStore();
    const renderer = fakeRenderer();
    const app = appWith({ coverLetterStore: letters, renderer, plan: 'pro' });
    const view = await savedLetter(letters);

    const first = await postLetter(app, view.id);
    expect(first.status).toBe(200);
    expect(first.headers.get('content-type')).toBe('application/pdf');
    expect(renderer.render).toHaveBeenCalledWith({
      letter,
      date: letterDate(view.created_at),
      watermarks: [],
    });

    const again = await postLetter(app, view.id);
    expect(again.headers.get('x-cvgs-render')).toBe('cached');
    expect(renderer.render).toHaveBeenCalledOnce();
  });

  it('holds a letter to the same gates as a resume', async () => {
    const letters = createInMemoryCoverLetterStore();
    const renderer = fakeRenderer();
    const foreign = await savedLetter(letters, 'someone-else');
    const own = await savedLetter(letters);

    const entitled = appWith({
      coverLetterStore: letters,
      renderer,
      plan: 'pro',
    });
    expect((await postLetter(entitled, foreign.id)).status).toBe(404);

    expect(renderer.render).not.toHaveBeenCalled();

    const free = appWith({ coverLetterStore: letters, renderer, plan: 'free' });
    expect((await postLetter(free, own.id)).status).toBe(200);
    expect(renderer.render).toHaveBeenLastCalledWith(
      expect.objectContaining({ watermarks: [BRAND_WATERMARK] }),
    );
  });
});
