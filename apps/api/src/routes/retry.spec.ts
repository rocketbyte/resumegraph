import { afterEach, vi } from 'vitest';
import type { LlmPort } from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryFailureLog } from '../dev/memory.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import {
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from '../testing/fake-llm.js';

/**
 * A model whose answers the test hands out one at a time; with none queued,
 * the call fails as a provider outage would.
 */
function scriptedLlm() {
  const queue: unknown[] = [];
  const llm: LlmPort = {
    async structured(schema) {
      if (queue.length === 0) throw new Error('provider unavailable');
      return {
        value: schema.parse(queue.shift()),
        usage: { inputTokens: 1, outputTokens: 1 },
      };
    },
  };
  return { llm, queue };
}

/* Grounds everything `sampleTailored` states, so the writer's checks pass. */
const RESUME =
  'Ada Lovelace — SRE at Acme (2020-01 – Present). Operated production Kubernetes clusters.';

function setup() {
  const { llm, queue } = scriptedLlm();
  const runStore = createInMemoryRunStore();
  const failureLog = createInMemoryFailureLog();
  const metering = createTestMetering();
  const app = createApp(
    buildDeps({
      llm,
      runStore,
      failureLog,
      meter: metering.meter,
      usageView: metering.usageView,
      owner: () => 'user-1',
    }),
  );
  const json = (body: unknown) => ({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const used = async () => (await metering.counters.read('user-1')).grant_count;
  return { app, queue, runStore, failureLog, json, used };
}

afterEach(() => vi.restoreAllMocks());
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('a failed run is retried from the step that failed', () => {
  it('rewrites from the stored answers, drawing no allowance', async () => {
    const { app, queue, runStore, failureLog, json, used } = setup();
    queue.push(sampleJobSpec, sampleGapReport);
    const created = (await (
      await app.request('/runs', json({ resume_text: RESUME, job_text: 'J' }))
    ).json()) as { run_id: string };
    const answer = { requirement_id: 'terraform', answer: 'I ran Kubernetes.' };

    // The writer fails: nothing queued.
    await (
      await app.request(
        `/runs/${created.run_id}/answers`,
        json({ answers: [answer] }),
      )
    ).text();
    const failed = (await (
      await app.request(`/runs/${created.run_id}`)
    ).json()) as { status: string; failure?: { step: string } };
    expect(failed).toMatchObject({
      status: 'failed',
      failure: { step: 'write' },
    });
    const spent = await used();

    queue.push(sampleTailored);
    const retried = await app.request(
      `/runs/${created.run_id}/retry`,
      json({}),
    );
    expect(await retried.text()).toContain('event: result');

    const run = await runStore.get(created.run_id, 'user-1');
    expect(run?.status).toBe('done');
    // The answer given before the failure is what the retry wrote from.
    expect(run?.answers?.map((a) => a.answer)).toEqual(['I ran Kubernetes.']);
    expect(await used()).toBe(spent);
    expect(failureLog.all().every((r) => r.resolved_at)).toBe(true);
  });

  it('analyzes again, drawing the allowance once in all', async () => {
    const { app, queue, runStore, failureLog, json, used } = setup();

    const res = await app.request(
      '/runs',
      json({ resume_text: RESUME, job_text: 'J' }),
    );
    expect(res.status).toBe(500);
    const [record] = failureLog.all();
    const runId = record.subject_id as string;
    // Refunded on failure.
    expect(await used()).toBe(0);

    queue.push(sampleJobSpec, sampleGapReport);
    const retried = await app.request(`/runs/${runId}/retry`, json({}));
    expect(retried.status).toBe(200);
    expect(await used()).toBe(1);
    expect((await runStore.get(runId, 'user-1'))?.status).toBe(
      'awaiting_answers',
    );
    expect(failureLog.all()[0].resolved_at).toBeTruthy();
  });

  it('refuses a run that has not failed', async () => {
    const { app, queue, json } = setup();
    queue.push(sampleJobSpec, sampleGapReport);
    const created = (await (
      await app.request('/runs', json({ resume_text: RESUME, job_text: 'J' }))
    ).json()) as { run_id: string };

    const res = await app.request(`/runs/${created.run_id}/retry`, json({}));
    expect(res.status).toBe(409);
  });

  it('counts a second failure as a second attempt', async () => {
    const { app, queue, failureLog, json } = setup();
    queue.push(sampleJobSpec, sampleGapReport);
    const created = (await (
      await app.request('/runs', json({ resume_text: RESUME, job_text: 'J' }))
    ).json()) as { run_id: string };

    await (
      await app.request(
        `/runs/${created.run_id}/answers`,
        json({ answers: [] }),
      )
    ).text();
    await (await app.request(`/runs/${created.run_id}/retry`, json({}))).text();

    expect(
      failureLog
        .all()
        .filter((r) => r.process === 'run.write')
        .map((r) => r.attempt),
    ).toEqual([1, 2]);
  });
});
