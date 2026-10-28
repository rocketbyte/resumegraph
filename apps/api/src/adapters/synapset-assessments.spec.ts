import { describe, expect, it } from 'vitest';
import {
  ASSESSMENT_STYLE,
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
  questions: [{ i: 0, q: 'What is a pod?', o: ['a', 'b', 'c', 'd'], d: 1 }],
};

describe('the Synapset adapter', () => {
  it('sends the topic and fixed wording, nothing about the candidate', async () => {
    const { provider, calls } = synapset({
      'POST /v1/assessments': () => [
        200,
        { status: 'ready', match: 'exact', assessment },
      ],
    });
    const prepared = await provider.prepare('Kubernetes');
    expect(prepared).toEqual({
      status: 'ready',
      paper: {
        id: 'a1',
        topic: 'Kubernetes',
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
      url: '/v1/assessments',
      method: 'POST',
      auth: 'Bearer synapset_sk_test',
      body: {
        topic: 'Kubernetes',
        style: ASSESSMENT_STYLE,
        locale: 'en',
        questionsPerLevel: 4,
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
    await expect(provider.prepare('Nonsense', 'j1')).rejects.toBeInstanceOf(
      AssessmentTopicRejectedError,
    );
    expect(calls.map((c) => c.method)).toEqual(['GET']);
  });

  it('waits on a job that is still running', async () => {
    const { provider } = synapset({
      'POST /v1/assessments': () => [
        202,
        { jobId: 'j1', status: 'pending', assessmentId: null, error: null },
        { 'retry-after': '3' },
      ],
    });
    expect(await provider.prepare('Rust')).toEqual({
      status: 'pending',
      job_id: 'j1',
      retry_after_s: 5,
    });
  });

  it('maps an expired paper and a service at capacity', async () => {
    const { provider } = synapset({
      'POST /v1/assessments/a1/grade': () => [404, { code: 'not_found' }],
      'POST /v1/assessments': () => [
        503,
        { code: 'generation_capacity_exhausted' },
        { 'retry-after': '120' },
      ],
    });
    await expect(provider.grade('a1', [0])).rejects.toBeInstanceOf(
      AssessmentExpiredError,
    );
    await expect(provider.prepare('Go')).rejects.toMatchObject({
      constructor: AssessmentServiceError,
      retryAfterSeconds: 120,
    });
  });
});
