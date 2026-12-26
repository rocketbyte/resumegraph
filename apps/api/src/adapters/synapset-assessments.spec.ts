import { describe, expect, it, vi } from 'vitest';
import {
  ASSESSMENT_BRIEFS,
  AssessmentExpiredError,
  AssessmentServiceError,
  AssessmentTopicRejectedError,
} from '@resumegraph/core';
import { createSynapsetAssessmentProvider } from './synapset-assessments.js';

type Call = { url: string; method: string; body: unknown; auth: string | null };

/** A Synapset stand-in that answers each path from a table. */
function synapset(
  routes: Record<
    string,
    (body: unknown) => [number, unknown, Record<string, string>?]
  >,
) {
  const calls: Call[] = [];
  const fetch = (async (input: string, init: RequestInit) => {
    const url = new URL(input);
    const body = init.body ? JSON.parse(init.body as string) : undefined;
    calls.push({
      url: url.pathname + url.search,
      method: init.method ?? 'GET',
      body,
      auth: new Headers(init.headers).get('authorization'),
    });
    const route = routes[`${init.method} ${url.pathname}`];
    const [status, payload, headers] = route ? route(body) : [404, {}];
    return new Response(JSON.stringify(payload), { status, headers });
  }) as unknown as typeof globalThis.fetch;
  const provider = createSynapsetAssessmentProvider({
    url: 'https://synapset.test/',
    apiKey: 'synapset_sk_test',
    fetch,
  });
  return { provider, calls };
}

const assessment = {
  id: 'a1',
  topic: 'Kubernetes',
  locale: 'es',
  questions: [{ i: 0, q: 'What is a pod?', o: ['a', 'b', 'c', 'd'], d: 1 }],
  slice: { nextCursor: '4.4.4' },
};

const first = (topic: string) => ({
  topic,
  kind: 'technical' as const,
  language: 'es' as const,
  attempt: 0,
  revisit: 2,
});

describe('the Synapset adapter', () => {
  it('sends the topic and fixed wording, nothing about the candidate', async () => {
    const { provider, calls } = synapset({
      'POST /v1/pools/next': () => [200, { status: 'ready', assessment }],
    });
    const prepared = await provider.prepare({
      ...first('Kubernetes'),
      cursor: '4.4.4',
      attempt: 1,
    });
    expect(prepared).toEqual({
      status: 'ready',
      paper: {
        id: 'a1',
        topic: 'Kubernetes',
        language: 'es',
        next_cursor: '4.4.4',
        questions: [
          {
            i: 0,
            prompt: 'What is a pod?',
            options: ['a', 'b', 'c', 'd'],
            kind: 'single',
            level: 1,
          },
        ],
      },
    });
    expect(calls[0]).toEqual({
      url: '/v1/pools/next',
      method: 'POST',
      auth: 'Bearer synapset_sk_test',
      body: {
        topic: 'Kubernetes',
        context: ASSESSMENT_BRIEFS.technical.context,
        locale: 'es',
        audience: 'adults',
        tone: 'professional',
        questionTypes: ASSESSMENT_BRIEFS.technical.question_types,
        questionsPerLevel: 7,
        poolSize: 100,
        revisit: 2,
        seed: 'attempt-1',
        cursor: '4.4.4',
      },
    });
  });

  it('notices a rejected topic from its job instead of asking again', async () => {
    const { provider, calls } = synapset({
      'GET /v1/jobs/j1': () => [
        200,
        {
          jobId: 'j1',
          status: 'failed',
          assessmentId: null,
          error: 'topic_rejected',
        },
      ],
    });
    const onRequest = vi.fn(async () => undefined);
    await expect(
      provider.prepare({ ...first('Nonsense'), job_id: 'j1', onRequest }),
    ).rejects.toBeInstanceOf(AssessmentTopicRejectedError);
    // Looking at a job writes nothing, so it is not another request for a paper.
    expect(onRequest).not.toHaveBeenCalled();
    expect(calls.map((c) => c.method)).toEqual(['GET']);
  });

  it('waits on a job that is still running', async () => {
    const { provider } = synapset({
      'POST /v1/pools/next': () => [
        202,
        { jobId: 'j1', status: 'pending', assessmentId: null, error: null },
        { 'retry-after': '3' },
      ],
    });
    expect(await provider.prepare(first('Rust'))).toEqual({
      status: 'pending',
      job_id: 'j1',
      retry_after_s: 5,
    });
  });

  it('leaves a paper at the size it was served, so one begun before a resize still grades', async () => {
    const { provider, calls } = synapset({
      'GET /v1/assessments/a1': () => [200, assessment],
      'POST /v1/assessments/a1/grade': () => [
        200,
        { score: 1, total: 1, results: [] },
      ],
    });
    await provider.paper('a1');
    await provider.grade('a1', [0]);
    expect(calls[0]?.url).toBe('/v1/assessments/a1');
    expect(calls[1]?.body).toEqual({ answers: [0] });
  });

  it('maps an expired paper and a service at capacity', async () => {
    const { provider } = synapset({
      'POST /v1/assessments/a1/grade': () => [404, { code: 'not_found' }],
      'POST /v1/pools/next': () => [
        503,
        { code: 'generation_capacity_exhausted' },
        { 'retry-after': '120' },
      ],
    });
    await expect(provider.grade('a1', [0])).rejects.toBeInstanceOf(
      AssessmentExpiredError,
    );
    await expect(provider.prepare(first('Go'))).rejects.toMatchObject({
      constructor: AssessmentServiceError,
      retryAfterSeconds: 120,
    });
  });
});
