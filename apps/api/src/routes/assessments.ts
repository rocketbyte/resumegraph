import { Hono, type Context } from 'hono';
import {
  ASSESSMENT_MAX_DURATION_S,
  AssessmentServiceError,
  AssessmentVisibilityRequestSchema,
  GradeAssessmentRequestSchema,
  PrepareAssessmentRequestSchema,
  applyAttempt,
  assessmentRevisit,
  assessmentTopics,
  availability,
  listAssessmentTopics,
  percentOf,
  scoreByLevel,
  toAssessmentResultView,
  topicHash,
  topicSlug,
  verdictBand,
  type AssessmentResult,
  type AssessmentTopic,
  type GradeAssessmentResponse,
  type PrepareAssessmentResponse,
  type Reservation,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';

/**
 * Skills assessments (`skills-assessments-core`, #146): the owner's topics,
 * preparing a topic's questions, grading an attempt, and publishing a score.
 *
 * No model call: questions and grading come from the assessment service, which
 * keeps a pool of questions per topic for every account; each account's place
 * in it is stored with its result, so a retake brings new questions. Preparing
 * and grading are rate limited per account.
 *
 * A take is what is metered, and it counts once it has a score (#149): reading
 * the allowance at prepare spares a candidate a paper they could not finish,
 * and the unit is drawn at grading, so an abandoned paper costs nothing.
 */
export function assessmentRoutes(deps: RunsDeps): Hono {
  const r = new Hono();
  const provider = deps.assessmentProvider;
  const results = deps.assessmentResultStore;

  /**
   * A topic by its address: one of the profile's skills, or one with a result
   * whose skill has since left the profile.
   */
  async function resolveTopic(
    owner: string,
    slug: string,
  ): Promise<{
    topic: AssessmentTopic;
    result: AssessmentResult | null;
  } | null> {
    const [profile, owned] = await Promise.all([
      deps.careerProfileStore.get(owner),
      results.listByOwner(owner),
    ]);
    const fromProfile = assessmentTopics(profile?.resume).find(
      (t) => t.slug === slug,
    );
    const stored = owned.find((r) =>
      fromProfile
        ? r.topic_key === fromProfile.key
        : topicSlug(r.topic_key) === slug,
    );
    if (fromProfile) return { topic: fromProfile, result: stored ?? null };
    if (!stored) return null;
    return {
      topic: {
        topic: stored.topic,
        key: stored.topic_key,
        slug,
        kind: 'general',
      },
      result: stored,
    };
  }

  const invalid = (c: Context, issues: unknown) =>
    c.json({ error: 'invalid_request', issues }, 400);

  r.get('/assessments', async (c) => {
    const owner = await deps.owner(c);
    const [profile, owned] = await Promise.all([
      deps.careerProfileStore.get(owner),
      results.listByOwner(owner),
    ]);
    return c.json({
      has_profile: profile !== null,
      topics: listAssessmentTopics(assessmentTopics(profile?.resume), owned),
    });
  });

  r.post('/assessments/prepare', async (c) => {
    const owner = await deps.owner(c);
    await deps.rateLimit(owner, 'assessment_prepare');
    const parsed = PrepareAssessmentRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) return invalid(c, parsed.error.issues);

    const found = await resolveTopic(owner, parsed.data.slug);
    if (!found) return c.json({ error: 'not_found' }, 404);
    const { topic, result } = found;
    const usage = await deps.usageView(owner);
    if (!availability(usage, 'assessment').allowed) {
      return c.json({ error: 'quota_exceeded' }, 402);
    }
    const view = result ? toAssessmentResultView(result) : null;

    let prepared: Awaited<ReturnType<typeof provider.prepare>>;
    try {
      const attempt = result?.attempts ?? 0;
      prepared = await provider.prepare({
        topic: topic.topic,
        kind: topic.kind,
        language: parsed.data.language,
        cursor: result?.cursors?.[parsed.data.language],
        attempt,
        revisit: assessmentRevisit(topic.key, attempt),
        job_id: parsed.data.job_id,
      });
    } catch (err) {
      if (!(err instanceof AssessmentServiceError)) throw err;
      const reference = await deps.reportFailure(err, {
        process: 'assessment.prepare',
        subjectId: topicHash(topic.key),
        ownerId: owner,
        retry: 'resend',
      });
      return c.json(
        {
          error: 'assessment_service_error',
          retry_after_s: err.retryAfterSeconds,
          ...(reference && { reference }),
        },
        503,
      );
    }

    const body: PrepareAssessmentResponse =
      prepared.status === 'ready'
        ? {
            status: 'ready',
            topic: topic.topic,
            paper: prepared.paper,
            result: view,
          }
        : {
            status: 'pending',
            topic: topic.topic,
            job_id: prepared.job_id,
            retry_after_s: prepared.retry_after_s,
            result: view,
          };
    return c.json(body, prepared.status === 'ready' ? 200 : 202);
  });

  r.post('/assessments/grade', async (c) => {
    const owner = await deps.owner(c);
    await deps.rateLimit(owner, 'assessment_grade');
    const parsed = GradeAssessmentRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) return invalid(c, parsed.error.issues);
    const request = parsed.data;

    const found = await resolveTopic(owner, request.slug);
    if (!found) return c.json({ error: 'not_found' }, 404);
    const { topic, result: stored } = found;
    const subjectId = topicHash(topic.key);

    // The provider grades one option per question; several are not gradable yet.
    if (request.answers.some((a) => Array.isArray(a))) {
      return c.json({ error: 'unsupported_answer' }, 400);
    }
    const answers = request.answers as (number | null)[];

    /* The app resends an attempt after a failure, which is not a second take. */
    const repeat = stored?.latest.attempt_id === request.attempt_id;
    let reservation: Reservation | null = null;
    const refund = async () => {
      if (!reservation) return;
      await deps.meter.release(reservation).catch(
        (error: unknown) =>
          void deps.reportFailure(error, {
            process: 'meter.release',
            ownerId: owner,
          }),
      );
    };

    let response: GradeAssessmentResponse;
    try {
      const paper = await provider.paper(request.assessment_id);
      if (answers.length !== paper.questions.length) {
        return c.json({ error: 'answer_count_mismatch' }, 400);
      }
      if (!repeat) {
        reservation = await deps.meter.reserve(owner, 'assessment');
        if (!reservation) return c.json({ error: 'quota_exceeded' }, 402);
      }
      const graded = await provider.grade(request.assessment_id, answers);

      const percent = percentOf(graded.score, graded.total);
      const duration_s = Math.min(
        Math.max(0, request.duration_s),
        ASSESSMENT_MAX_DURATION_S,
      );
      const record = await results.update(owner, topic.key, (current) =>
        applyAttempt(current, {
          owner_id: owner,
          topic_key: topic.key,
          topic: topic.topic,
          attempt_id: request.attempt_id,
          // From the provider's stored paper, not the request: a client cannot
          // move its own place in the questions.
          position:
            paper.language && paper.next_cursor
              ? { language: paper.language, cursor: paper.next_cursor }
              : undefined,
          score: {
            score: graded.score,
            total: graded.total,
            percent,
            taken_at: new Date().toISOString(),
            duration_s,
          },
        }),
      );
      response = {
        score: graded.score,
        total: graded.total,
        percent,
        band: verdictBand(percent),
        by_level: scoreByLevel(paper.questions, graded.results),
        duration_s,
        review: graded.results.map((g) => ({
          i: g.i,
          correct: g.correct,
          chosen: answers[g.i] ?? null,
          answer: g.answer,
          explanation: g.explanation,
        })),
        result: toAssessmentResultView(record),
      };
    } catch (err) {
      await refund();
      if (!(err instanceof AssessmentServiceError)) throw err;
      // The app still holds the answers and resends the same attempt.
      const reference = await deps.reportFailure(err, {
        process: 'assessment.grade',
        subjectId,
        ownerId: owner,
        retry: 'resend',
      });
      return c.json(
        {
          error: 'assessment_service_error',
          retry_after_s: err.retryAfterSeconds,
          ...(reference && { reference }),
        },
        503,
      );
    }
    await deps.resolveFailure(owner, subjectId, 'assessment.grade');
    return c.json(response);
  });

  r.put('/assessments/:slug/visibility', async (c) => {
    const owner = await deps.owner(c);
    const parsed = AssessmentVisibilityRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) return invalid(c, parsed.error.issues);
    const found = await resolveTopic(owner, c.req.param('slug'));
    if (!found?.result) return c.json({ error: 'not_found' }, 404);
    const updated = await results.setPublic(
      owner,
      found.topic.key,
      parsed.data.public,
    );
    if (!updated) return c.json({ error: 'not_found' }, 404);
    return c.json(toAssessmentResultView(updated));
  });

  r.delete('/assessments/:slug', async (c) => {
    const owner = await deps.owner(c);
    const found = await resolveTopic(owner, c.req.param('slug'));
    if (found?.result) await results.remove(owner, found.topic.key);
    return c.body(null, 204);
  });

  return r;
}
