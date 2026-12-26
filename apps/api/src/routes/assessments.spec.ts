import { afterEach, describe, expect, it } from 'vitest';
import {
  AssessmentServiceError,
  DEFAULT_SHARE_VISIBILITY,
  ResumeObjectSchema,
  type AssessmentPaper,
  type AssessmentProvider,
  type GradeAssessmentResponse,
  type ShareStatus,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryAssessmentResultStore,
  createInMemoryCareerProfileStore,
  createInMemorySharedResumeStore,
} from '../dev/memory.js';
import { unavailableAssessmentProvider } from '../adapters/synapset-assessments.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import { sampleTailored } from '../testing/fake-llm.js';

const OWNER = 'owner-1';
const json = { 'content-type': 'application/json' };

/* Three questions, one per level; the first option is always right. */
const paper = (topic: string): AssessmentPaper => ({
  id: `paper-${topic}`,
  topic,
  questions: [1, 2, 3].map((level, i) => ({
    i,
    prompt: `Q${i}`,
    options: ['right', 'wrong', 'wrong', 'wrong'],
    kind: 'single' as const,
    level: level as 1 | 2 | 3,
  })),
});

function fakeProvider(
  opts: { failGrade?: boolean } = {},
): AssessmentProvider & {
  topics: string[];
  cursors: (string | undefined)[];
} {
  const topics: string[] = [];
  const cursors: (string | undefined)[] = [];
  return {
    topics,
    cursors,
    async prepare({ topic, cursor, onRequest }) {
      await onRequest?.();
      topics.push(topic);
      cursors.push(cursor);
      if (topic === 'Rust') {
        return { status: 'pending', job_id: 'job-1', retry_after_s: 5 };
      }
      return { status: 'ready', paper: paper(topic) };
    },
    async paper(id) {
      return {
        ...paper(id.replace('paper-', '')),
        language: 'es' as const,
        next_cursor: '1.1.1',
      };
    },
    async grade(_id, answers) {
      if (opts.failGrade) throw new AssessmentServiceError('down');
      const results = answers.map((a, i) => ({
        i,
        correct: a === 0,
        answer: 0,
        explanation: `because ${i}`,
      }));
      return {
        score: results.filter((r) => r.correct).length,
        total: answers.length,
        results,
      };
    },
  };
}

async function setup(
  opts: {
    provider?: AssessmentProvider;
    skills?: string[];
  } = {},
) {
  const careerProfileStore = createInMemoryCareerProfileStore();
  const runStore = createInMemoryRunStore();
  const metering = createTestMetering();
  const app = createApp(
    buildDeps({
      runStore,
      careerProfileStore,
      sharedResumeStore: createInMemorySharedResumeStore(),
      assessmentResultStore: createInMemoryAssessmentResultStore(),
      assessmentProvider: opts.provider ?? fakeProvider(),
      meter: metering.meter,
      usageView: metering.usageView,
      owner: () => OWNER,
      publicLimitConfig: {
        addressKey: 'test-key',
        perHour: { public_read: 100, public_view: 100 },
      },
    }),
  );
  if (opts.skills) {
    await careerProfileStore.put(
      {
        owner_id: OWNER,
        resume: ResumeObjectSchema.parse({
          name: 'Ada',
          contact: {},
          links: [],
          summary: 'Engineer',
          experience: [],
          education: [],
          skills: [{ category: 'Tools', items: opts.skills }],
        }),
        sources: [],
        provenance: [],
        evidence: [],
      },
      0,
    );
  }
  const post = (path: string, body: unknown) =>
    app.request(path, {
      method: 'POST',
      headers: json,
      body: JSON.stringify(body),
    });
  const grade = async (answers: (number | null)[], attempt_id: string) => {
    const res = await post('/assessments/grade', {
      slug: 'kubernetes',
      assessment_id: 'paper-Kubernetes',
      attempt_id,
      answers,
      duration_s: 300,
    });
    return { res, body: (await res.json()) as GradeAssessmentResponse };
  };
  return { app, runStore, post, grade, metering };
}

const A1 = '00000000-0000-4000-8000-000000000001';
const A2 = '00000000-0000-4000-8000-000000000002';

afterEach(() => {
  delete process.env['CVGS_LIMIT_ASSESSMENT_GRADE_PER_HOUR'];
});

describe('assessment topics', () => {
  it('lists each skill in the career profile once', async () => {
    const t = await setup({
      skills: ['TypeScript', 'typescript ', 'Kubernetes'],
    });
    const body = await (await t.app.request('/assessments')).json();
    expect(body.has_profile).toBe(true);
    expect(body.topics.map((x: { topic: string }) => x.topic)).toEqual([
      'TypeScript',
      'Kubernetes',
    ]);
  });

  it('says when there is no career profile yet', async () => {
    const t = await setup();
    const body = await (await t.app.request('/assessments')).json();
    expect(body).toEqual({ has_profile: false, topics: [] });
  });
});

describe('preparing a topic', () => {
  it('serves the questions without their answers and sends only the topic', async () => {
    const provider = fakeProvider();
    const t = await setup({ provider, skills: ['Kubernetes'] });
    const res = await t.post('/assessments/prepare', { slug: 'kubernetes' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.paper.questions).toHaveLength(3);
    expect(JSON.stringify(body)).not.toMatch(/"answer"|explanation/);
    expect(provider.topics).toEqual(['Kubernetes']);
  });

  it('asks the app to wait while the topic is written', async () => {
    const t = await setup({ skills: ['Rust'] });
    const res = await t.post('/assessments/prepare', { slug: 'rust' });
    expect(res.status).toBe(202);
    expect(await res.json()).toMatchObject({
      status: 'pending',
      job_id: 'job-1',
      retry_after_s: 5,
    });
  });

  it('stops asking for papers at twenty-five a day, though none is ever graded', async () => {
    const provider = fakeProvider();
    const t = await setup({ provider, skills: ['Kubernetes'] });
    const ask = () => t.post('/assessments/prepare', { slug: 'kubernetes' });
    for (let i = 0; i < 25; i++) expect((await ask()).status).toBe(200);
    const refused = await ask();
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBeTruthy();
    expect(provider.topics).toHaveLength(25);
  });

  it('says assessments are unavailable when no service is configured', async () => {
    const t = await setup({
      provider: unavailableAssessmentProvider,
      skills: ['Kubernetes'],
    });
    const res = await t.post('/assessments/prepare', { slug: 'kubernetes' });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'assessments_unavailable' });
  });

  it('refuses a topic that is not the owner’s', async () => {
    const t = await setup({ skills: ['Kubernetes'] });
    const res = await t.post('/assessments/prepare', { slug: 'cobol' });
    expect(res.status).toBe(404);
  });
});

describe('grading an attempt', () => {
  it('continues a retake in its own language, whatever the client sends', async () => {
    const provider = fakeProvider();
    const t = await setup({ provider, skills: ['Kubernetes'] });
    await t.grade([0, 0, 0], A1);
    await t.post('/assessments/prepare', {
      slug: 'kubernetes',
      language: 'es',
      cursor: '99.99.99',
    });
    await t.post('/assessments/prepare', {
      slug: 'kubernetes',
      language: 'fr',
    });
    expect(provider.cursors).toEqual(['1.1.1', undefined]);
  });

  it('scores, reviews, and keeps the best score across attempts', async () => {
    const t = await setup({ skills: ['Kubernetes'] });
    const first = await t.grade([0, 0, 1], A1);
    expect(first.res.status).toBe(200);
    expect(first.body).toMatchObject({
      score: 2,
      total: 3,
      percent: 67,
      band: 'good',
      by_level: {
        easy: { score: 1, total: 1 },
        medium: { score: 1, total: 1 },
        hard: { score: 0, total: 1 },
      },
    });
    expect(first.body.review[2]).toMatchObject({ chosen: 1, answer: 0 });

    // The same attempt sent again counts once.
    const again = await t.grade([0, 0, 1], A1);
    expect(again.body.result.attempts).toBe(1);

    const lower = await t.grade([1, 1, 1], A2);
    expect(lower.body.result).toMatchObject({
      attempts: 2,
      best: { percent: 67 },
      latest: { percent: 0 },
    });

    const list = await (await t.app.request('/assessments')).json();
    expect(list.topics[0].result.best.percent).toBe(67);
  });

  it('keeps the attempt when grading fails, for the app to resend', async () => {
    const t = await setup({
      provider: fakeProvider({ failGrade: true }),
      skills: ['Kubernetes'],
    });
    const { res, body } = await t.grade([0, 0, 0], A1);
    expect(res.status).toBe(503);
    expect(body).toMatchObject({ error: 'assessment_service_error' });
    const list = await (await t.app.request('/assessments')).json();
    expect(list.topics[0].result).toBeNull();
  });

  it('refuses answers that do not match the questions', async () => {
    const t = await setup({ skills: ['Kubernetes'] });
    const { res } = await t.grade([0, 0], A1);
    expect(res.status).toBe(400);
  });

  it('limits grading per account', async () => {
    process.env['CVGS_LIMIT_ASSESSMENT_GRADE_PER_HOUR'] = '1';
    const t = await setup({ skills: ['Kubernetes'] });
    expect((await t.grade([0, 0, 0], A1)).res.status).toBe(200);
    const { res } = await t.grade([0, 0, 0], A2);
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBeTruthy();
  });
});

describe('Pro’s assessments', () => {
  it('have no monthly limit, and stop at ten new attempts a day', async () => {
    const t = await setup({ skills: ['Kubernetes'] });
    await t.metering.subscriptions.upsert({
      uid: OWNER,
      plan: 'pro',
      provider: 'paypal',
      provider_subscription_id: 'I-TEST',
      status: 'active',
      cancel_at_period_end: false,
      updated_at: '2026-07-01T00:00:00.000Z',
    });
    const attempt = (n: number) =>
      `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
    for (let n = 1; n <= 10; n++) {
      expect((await t.grade([0, 0, 0], attempt(n))).res.status).toBe(200);
    }
    // Resending the last one is not another take.
    expect((await t.grade([0, 0, 0], attempt(10))).res.status).toBe(200);

    const { res } = await t.grade([0, 0, 0], attempt(11));
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBeTruthy();
    expect(await t.metering.counters.read(OWNER)).toMatchObject({
      assessments: 10,
      count: 0,
    });
  });
});

describe('the free allowance', () => {
  const A3 = '00000000-0000-4000-8000-000000000003';
  const A4 = '00000000-0000-4000-8000-000000000004';
  const left = async (t: Awaited<ReturnType<typeof setup>>) =>
    (await t.metering.usageView(OWNER)).assessments_remaining;

  it('scores three takes, then refuses a fourth at grading and at prepare', async () => {
    const t = await setup({ skills: ['Kubernetes'] });
    for (const attempt of [A1, A2, A3]) {
      expect((await t.grade([0, 0, 0], attempt)).res.status).toBe(200);
    }
    expect(await left(t)).toBe(0);
    expect((await t.grade([0, 0, 0], A4)).res.status).toBe(402);
    const prepared = await t.post('/assessments/prepare', {
      slug: 'kubernetes',
      language: 'en',
    });
    expect(prepared.status).toBe(402);
  });

  it('draws once for an attempt resent after it was scored', async () => {
    const t = await setup({ skills: ['Kubernetes'] });
    await t.grade([0, 0, 0], A1);
    await t.grade([0, 0, 0], A1);
    expect(await left(t)).toBe(2);
  });

  it('gives a take back when grading fails', async () => {
    const t = await setup({
      skills: ['Kubernetes'],
      provider: fakeProvider({ failGrade: true }),
    });
    expect((await t.grade([0, 0, 0], A1)).res.status).toBe(503);
    expect(await left(t)).toBe(3);
  });
});

describe('publishing a score', () => {
  it('shows only published scores on every link, and withdraws them at once', async () => {
    const t = await setup({ skills: ['Kubernetes', 'TypeScript'] });
    await t.grade([0, 0, 1], A1);
    const run = await t.runStore.create({
      owner_id: OWNER,
      resume_text: 'x',
      job_text: 'y',
    });
    await t.runStore.update(run.run_id, OWNER, {
      status: 'done',
      result: sampleTailored,
    });
    const shared = (await (
      await t.app.request(`/runs/${run.run_id}/share`, {
        method: 'PUT',
        headers: json,
        body: JSON.stringify({ visibility: DEFAULT_SHARE_VISIBILITY }),
      })
    ).json()) as ShareStatus;
    const open = async () =>
      (
        await (
          await t.app.request(`/public/resumes/${shared.link_id}`, {
            headers: { 'x-forwarded-for': '203.0.113.7' },
          })
        ).json()
      ).assessments;

    expect(await open()).toEqual([]);

    const visibility = (isPublic: boolean) =>
      t.app.request('/assessments/kubernetes/visibility', {
        method: 'PUT',
        headers: json,
        body: JSON.stringify({ public: isPublic }),
      });
    expect((await visibility(true)).status).toBe(200);
    expect(await open()).toEqual([
      { topic: 'Kubernetes', percent: 67, taken_at: expect.any(String) },
    ]);

    await visibility(false);
    expect(await open()).toEqual([]);
  });
});
