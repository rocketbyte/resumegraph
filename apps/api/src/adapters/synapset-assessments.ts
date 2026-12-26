import { z } from 'zod';
import {
  ASSESSMENT_AUDIENCE,
  ASSESSMENT_BRIEFS,
  ASSESSMENT_POOL_SIZE,
  ASSESSMENT_QUESTIONS_PER_LEVEL,
  ASSESSMENT_TONE,
  AssessmentExpiredError,
  AssessmentLanguageSchema,
  AssessmentPaperSchema,
  AssessmentServiceError,
  AssessmentsNotConfiguredError,
  AssessmentTopicRejectedError,
  type AssessmentGrading,
  type AssessmentPaper,
  type AssessmentProvider,
} from '@resumegraph/core';

/**
 * The one `AssessmentProvider` adapter (`skills-assessments-core`, #146):
 * Synapset, our assessment service, over its server-to-server API.
 *
 * What it sends is the whole privacy story: the topic, a fixed brief, the
 * language chosen, counts, a position in the topic's questions and the attempt number; answers when
 * grading. Nothing about the candidate, so every account shares one pool per
 * topic. Lifetime and the pool's real ceiling are Synapset's, not ours to set.
 * Synapset's wire names (`q`, `o`, `d`, `a`, `e`) stop here.
 *
 * No retries of its own: the app's wait loop is the retry, and a grade is
 * resent by the app with the same attempt.
 */

/** Synapset scales to zero: a cold start alone takes about 13 s. */
const TIMEOUT_MS = 25_000;
/** Synapset asks for 3 s; a few more spares its quota while a topic is written. */
const MIN_RETRY_AFTER_S = 5;

const QuestionWire = z.object({
  i: z.number().int(),
  q: z.string(),
  o: z.array(z.string()),
  d: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});
const AssessmentWire = z.object({
  id: z.string(),
  topic: z.string(),
  locale: AssessmentLanguageSchema.optional(),
  questions: z.array(QuestionWire),
  slice: z.object({ nextCursor: z.string() }).optional(),
});
const ReadyWire = z.object({
  status: z.literal('ready'),
  assessment: AssessmentWire,
});
const JobWire = z.object({
  jobId: z.string(),
  status: z.enum(['pending', 'running', 'done', 'failed']),
  error: z
    .enum([
      'topic_rejected',
      'generation_capacity_exhausted',
      'generation_failed',
    ])
    .nullable(),
});
const GradeWire = z.object({
  score: z.number().int(),
  total: z.number().int(),
  results: z.array(
    z.object({
      i: z.number().int(),
      correct: z.boolean(),
      a: z.number().int(),
      e: z.string(),
    }),
  ),
});

function toPaper(wire: z.infer<typeof AssessmentWire>): AssessmentPaper {
  return AssessmentPaperSchema.parse({
    id: wire.id,
    topic: wire.topic,
    ...(wire.locale && { language: wire.locale }),
    ...(wire.slice && { next_cursor: wire.slice.nextCursor }),
    questions: wire.questions.map((q) => ({
      i: q.i,
      prompt: q.q,
      options: q.o,
      kind: 'single',
      level: q.d,
    })),
  });
}

function retryAfter(res: Response, fallback = 30): number {
  const seconds = Number(res.headers.get('retry-after'));
  return Number.isFinite(seconds) && seconds > 0
    ? Math.ceil(seconds)
    : fallback;
}

export interface SynapsetConfig {
  url: string;
  apiKey: string;
  fetch?: typeof fetch;
}

export function createSynapsetAssessmentProvider(
  config: SynapsetConfig,
): AssessmentProvider {
  const base = config.url.replace(/\/+$/, '');
  const doFetch = config.fetch ?? fetch;

  async function call(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
  ): Promise<Response> {
    let res: Response;
    try {
      res = await doFetch(`${base}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${config.apiKey}`,
          ...(body !== undefined && { 'content-type': 'application/json' }),
        },
        ...(body !== undefined && { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      throw new AssessmentServiceError(
        `assessment service unreachable: ${(error as Error).name}`,
      );
    }
    // Our key refused, a limit, or the service down: none is the caller's doing.
    if (res.status === 401 || res.status === 403) {
      throw new AssessmentServiceError(
        'assessment service refused the key',
        60,
        res.status,
      );
    }
    if (res.status === 429 || res.status >= 500) {
      throw new AssessmentServiceError(
        `assessment service status ${res.status}`,
        retryAfter(res),
        res.status,
      );
    }
    return res;
  }

  async function json<T>(res: Response, schema: z.ZodType<T>): Promise<T> {
    const parsed = schema.safeParse(await res.json().catch(() => null));
    if (!parsed.success) {
      throw new AssessmentServiceError(
        `assessment service sent an unexpected ${res.status} response`,
        30,
        res.status,
      );
    }
    return parsed.data;
  }

  return {
    async prepare({
      topic,
      kind,
      language,
      cursor,
      attempt,
      revisit,
      job_id: jobId,
      onRequest,
    }) {
      // A job that failed is re-run by a repeated request, at the quota's
      // expense: look at how it ended before asking again.
      if (jobId) {
        const res = await call('GET', `/v1/jobs/${encodeURIComponent(jobId)}`);
        if (res.ok) {
          const job = await json(res, JobWire);
          if (job.status === 'failed') {
            if (job.error === 'topic_rejected') {
              throw new AssessmentTopicRejectedError();
            }
            throw new AssessmentServiceError(
              `assessment generation failed: ${job.error ?? 'unknown'}`,
              job.error === 'generation_capacity_exhausted' ? 300 : 30,
            );
          }
          if (job.status !== 'done') {
            return {
              status: 'pending',
              job_id: job.jobId,
              retry_after_s: Math.max(MIN_RETRY_AFTER_S, retryAfter(res, 5)),
            };
          }
        }
      }

      const { context, question_types } = ASSESSMENT_BRIEFS[kind];
      await onRequest?.();
      const res = await call('POST', '/v1/pools/next', {
        topic,
        context,
        locale: language,
        audience: ASSESSMENT_AUDIENCE,
        tone: ASSESSMENT_TONE,
        questionTypes: question_types,
        questionsPerLevel: ASSESSMENT_QUESTIONS_PER_LEVEL,
        poolSize: ASSESSMENT_POOL_SIZE,
        revisit,
        seed: `attempt-${attempt}`,
        ...(cursor && { cursor }),
      });
      if (res.status === 200) {
        return {
          status: 'ready',
          paper: toPaper((await json(res, ReadyWire)).assessment),
        };
      }
      if (res.status === 202) {
        const job = await json(res, JobWire);
        return {
          status: 'pending',
          job_id: job.jobId,
          retry_after_s: Math.max(MIN_RETRY_AFTER_S, retryAfter(res, 5)),
        };
      }
      // A 400 means the topic itself does not pass the service's rules.
      if (res.status === 400) throw new AssessmentTopicRejectedError();
      throw new AssessmentServiceError(
        `assessment service status ${res.status}`,
        30,
        res.status,
      );
    },

    async paper(assessmentId) {
      // No count: a paper keeps the size it was served at, whatever the size is today.
      const res = await call(
        'GET',
        `/v1/assessments/${encodeURIComponent(assessmentId)}`,
      );
      if (res.status === 404) throw new AssessmentExpiredError();
      if (!res.ok) {
        throw new AssessmentServiceError(
          `assessment service status ${res.status}`,
          30,
          res.status,
        );
      }
      return toPaper(await json(res, AssessmentWire));
    },

    async grade(assessmentId, answers): Promise<AssessmentGrading> {
      const res = await call(
        'POST',
        `/v1/assessments/${encodeURIComponent(assessmentId)}/grade`,
        { answers },
      );
      if (res.status === 404) throw new AssessmentExpiredError();
      if (!res.ok) {
        throw new AssessmentServiceError(
          `assessment service status ${res.status}`,
          30,
          res.status,
        );
      }
      const graded = await json(res, GradeWire);
      return {
        score: graded.score,
        total: graded.total,
        results: graded.results.map((r) => ({
          i: r.i,
          correct: r.correct,
          answer: r.a,
          explanation: r.e,
        })),
      };
    },
  };
}

/** The provider when none is configured: the section says it is unavailable. */
export const unavailableAssessmentProvider: AssessmentProvider = {
  prepare: () => Promise.reject(new AssessmentsNotConfiguredError()),
  paper: () => Promise.reject(new AssessmentsNotConfiguredError()),
  grade: () => Promise.reject(new AssessmentsNotConfiguredError()),
};
