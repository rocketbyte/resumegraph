import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from '../testing/fake-llm.js';
import type {
  CreateRunResponse,
  RunStore,
  RunView,
  UsageMeter,
} from '@cvgs/core';

const routing = { writerModel: 'writer-x', analystModel: 'analyst-x', extractorModel: 'extractor-x' };

const jsonOf = async <T>(res: Response): Promise<T> =>
  (await res.json()) as T;

function appWith(
  responses: unknown[],
  opts: { runStore?: RunStore; meter?: UsageMeter; owner?: string } = {},
) {
  const llm = new FakeLlm(responses);
  const runStore = opts.runStore ?? createInMemoryRunStore();
  const app = createApp(
    buildDeps({
      llm,
      runStore,
      routing,
      meter: opts.meter ?? createTestMetering().meter,
      usageView: async () => ({
        plan: 'free',
        limit: 3,
        used: 0,
        remaining: 3,
        period: '2026-07',
      }),
      owner: () => opts.owner ?? 'user-1',
    }),
  );
  return { app, llm, runStore };
}

const createBody = { resume_text: 'RESUME', job_text: 'JOB' };

describe('POST /runs', () => {
  it('creates a run and returns match_score + questions, no resume text', async () => {
    const { app } = appWith([sampleJobSpec, sampleGapReport]);
    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify(createBody),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(200);
    const body = await jsonOf<CreateRunResponse>(res);
    expect(body.run_id).toBeTruthy();
    expect(body.match_score).toBe(55);
    expect(body.questions).toHaveLength(1); // only the weak (terraform) req
    expect(JSON.stringify(body)).not.toContain('RESUME');
  });

  it('rejects an invalid body with 400 and makes no LLM call', async () => {
    const { app, llm } = appWith([sampleJobSpec, sampleGapReport]);
    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify({ job_text: 'JOB' }), // missing resume_text
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(400);
    expect(llm.calls).toHaveLength(0);
  });

  it('blocks the run when the meter refuses the reservation', async () => {
    const refusingMeter: UsageMeter = {
      async reserve() {
        return null;
      },
      async commit() {
        /* no-op */
      },
      async release() {
        /* no-op */
      },
    };
    const { app, llm } = appWith([sampleJobSpec, sampleGapReport], {
      meter: refusingMeter,
    });
    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify(createBody),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(402);
    expect(llm.calls).toHaveLength(0);
  });

  it('releases the reservation when analyze fails', async () => {
    let released = 0;
    const meter: UsageMeter = {
      async reserve() {
        return { id: 'r1', owner_id: 'user-1' };
      },
      async commit() {
        /* no-op */
      },
      async release() {
        released += 1;
      },
    };
    // invalid job spec on every attempt -> analyze throws
    const { app } = appWith([{ bad: true }, { bad: true }, { bad: true }], {
      meter,
    });
    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify(createBody),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(500);
    expect(released).toBe(1);
  });
});

describe('POST /runs/:id/answers', () => {
  it('streams deltas then a result and persists the tailored resume', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith([sampleJobSpec, sampleGapReport, sampleTailored], {
      runStore: store,
    });

    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );

    const res = await app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({
        answers: [{ requirement_id: 'terraform', answer: 'Yes, 3 years' }],
      }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('event: delta');
    expect(text).toContain('event: result');

    const view = await jsonOf<RunView>(
      await app.request(`/runs/${created.run_id}`),
    );
    expect(view.status).toBe('done');
    expect(view.result?.still_missing).toContain('terraform');
    expect(JSON.stringify(view)).not.toContain('RESUME');
  });

  it('refuses answers for a run owned by someone else', async () => {
    const store = createInMemoryRunStore();
    const owned = appWith([sampleJobSpec, sampleGapReport], {
      runStore: store,
      owner: 'user-1',
    });
    const created = await jsonOf<CreateRunResponse>(
      await owned.app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );

    // Different owner, same store
    const intruder = appWith([sampleTailored], {
      runStore: store,
      owner: 'user-2',
    });
    const res = await intruder.app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({ answers: [] }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(404);
    expect(intruder.llm.calls).toHaveLength(0);
  });
});
