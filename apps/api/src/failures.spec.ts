import { afterEach, vi } from 'vitest';
import {
  LlmValidationExhaustedError,
  RateLimitedError,
  UnauthorizedError,
  type FailureLog,
} from '@resumegraph/core';
import { createApp } from './app.js';
import { buildDeps, type RunsDeps } from './composition.js';
import { createInMemoryFailureLog } from './dev/memory.js';
import { isExpectedOutcome, makeReportFailure } from './failures.js';
import { createInMemoryRunStore } from './testing/in-memory-run-store.js';
import { FakeLlm } from './testing/fake-llm.js';

afterEach(() => vi.restoreAllMocks());

describe('what counts as a failure', () => {
  it('names the designed outcomes and nothing else', () => {
    expect(isExpectedOutcome(new UnauthorizedError())).toBe(true);
    expect(isExpectedOutcome(new RateLimitedError(60))).toBe(true);
    // A domain error is not an outcome by default.
    expect(isExpectedOutcome(new LlmValidationExhaustedError())).toBe(false);
    expect(isExpectedOutcome(new Error('boom'))).toBe(false);
  });
});

describe('a reported failure is audited for retry', () => {
  it('records ids and codes, never the message', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const log = createInMemoryFailureLog();
    const report = makeReportFailure(log);

    await report(new LlmValidationExhaustedError('quoted: Jordan Reyes'), {
      process: 'run.write',
      subjectId: 'run-1',
      ownerId: 'user-1',
      retry: 'server',
    });

    const [record] = log.all();
    expect(record).toMatchObject({
      owner_id: 'user-1',
      process: 'run.write',
      subject_id: 'run-1',
      error_class: 'LlmValidationExhaustedError',
      error_code: 'llm_validation_exhausted',
      retry: 'server',
      attempt: 1,
    });
    expect(JSON.stringify(record)).not.toContain('Jordan');
  });

  it('counts repeated failures of the same process on the same subject', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const log = createInMemoryFailureLog();
    const report = makeReportFailure(log);
    const context = {
      process: 'run.write',
      subjectId: 'run-1',
      ownerId: 'user-1',
      retry: 'server',
    } as const;

    await report(new Error('first'), context);
    await report(new Error('second'), context);

    expect(log.all().map((r) => r.attempt)).toEqual([1, 2]);
  });

  it('does not audit an operation that is not a retryable process', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const log = createInMemoryFailureLog();
    await makeReportFailure(log)(new Error('x'), { process: 'run.enrich' });
    expect(log.all()).toHaveLength(0);
  });

  it('never throws when the record cannot be written', async () => {
    const errors = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const broken: FailureLog = {
      record: () => Promise.reject(new Error('firestore down')),
      latestOpen: async () => null,
      resolve: async () => undefined,
      removeAllForOwner: async () => 0,
    };
    await expect(
      makeReportFailure(broken)(new Error('original'), {
        process: 'run.analyze',
        ownerId: 'user-1',
        retry: 'server',
      }),
    ).resolves.toBeUndefined();
    // Both the failure and the failure to record it were reported.
    expect(errors).toHaveBeenCalledTimes(2);
  });
});

describe('handled failures in the routes', () => {
  it('reports and audits a failed analysis, and marks the run failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const failureLog = createInMemoryFailureLog();
    const runStore = createInMemoryRunStore();
    const app = createApp(
      buildDeps({
        // No responses queued: the first model call fails.
        llm: new FakeLlm([]),
        runStore,
        failureLog,
        owner: () => 'user-1',
      }),
    );

    const res = await app.request('/runs', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ resume_text: 'RESUME', job_text: 'JOB' }),
    });

    expect(res.status).toBe(500);
    const [record] = failureLog.all();
    expect(record).toMatchObject({
      process: 'run.analyze',
      owner_id: 'user-1',
      retry: 'server',
    });
    const run = await runStore.get(record.subject_id as string, 'user-1');
    expect(run?.status).toBe('failed');
  });

  it('reports a run it could not even mark failed', async () => {
    const errors = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const runStore = createInMemoryRunStore();
    const update = runStore.update.bind(runStore);
    runStore.update = async (id, owner, patch) => {
      if (patch.status === 'failed') throw new Error('write refused');
      return update(id, owner, patch);
    };
    const app = createApp(
      buildDeps({ llm: new FakeLlm([]), runStore, owner: () => 'user-1' }),
    );

    await app.request('/runs', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ resume_text: 'RESUME', job_text: 'JOB' }),
    });

    expect(
      errors.mock.calls.some((call) =>
        String(call[0]).includes('[run.mark_failed]'),
      ),
    ).toBe(true);
  });
});

describe('every domain error has a deliberate status', () => {
  const appThrowing = (error: Error) =>
    createApp({
      owner: async () => {
        throw error;
      },
      reportFailure: makeReportFailure(createInMemoryFailureLog()),
    } as unknown as RunsDeps);

  it('answers a model failure 502', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await appThrowing(new LlmValidationExhaustedError()).request(
      '/usage',
    );
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ error: 'model_output_failed' });
  });

  it('answers a rate limit 429 without reporting it', async () => {
    const errors = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const res = await appThrowing(new RateLimitedError(30)).request('/usage');
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('30');
    expect(errors).not.toHaveBeenCalled();
  });
});

describe('audit records expire', () => {
  it('does not report an expired record as open', async () => {
    let now = new Date('2026-09-01T00:00:00Z');
    const log = createInMemoryFailureLog(() => now);
    await log.record({
      owner_id: 'user-1',
      process: 'run.write',
      subject_id: 'run-1',
      error_class: 'Error',
      retry: 'server',
    });
    expect(
      await log.latestOpen('user-1', 'run-1', ['run.write']),
    ).not.toBeNull();

    now = new Date('2026-10-02T00:00:00Z');
    expect(await log.latestOpen('user-1', 'run-1', ['run.write'])).toBeNull();
  });
});
