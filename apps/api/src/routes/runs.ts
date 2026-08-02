import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import {
  applyPresentation,
  attributedRoles,
  careerProfileHasContent,
  CreateRunRequestSchema,
  deriveMatchScoreAfter,
  PutPresentationRequestSchema,
  reconcileAttribution,
  scoreAfterTailoring,
  SubmitAnswersRequestSchema,
  summarizeJob,
  type InterviewAnswer,
  type ResumeObject,
  type ResumePresentation,
  type RoleOption,
  type RunView,
} from '@cvgs/core';
import {
  deriveQuestions,
  type NodeUsage,
  type WriterAnswer,
} from '@cvgs/agents';
import type { RunsDeps } from '../composition.js';

/** In dev, include the error message in the response to aid debugging. */
function devDetail(err: unknown): { detail?: string } {
  const dev =
    process.env['CVGS_STORE'] === 'memory' ||
    process.env['CVGS_AUTH'] === 'dev';
  return dev
    ? { detail: err instanceof Error ? err.message : String(err) }
    : {};
}

/**
 * Emit per-node token usage so a deployment has a per-run cost signal. The
 * pipeline has always reported this and the route discarded it, which is how a
 * ~7x cost overrun went unnoticed. Token counts only — never resume text or
 * answers (PII). See `llm-cost-optimization`.
 */
function logUsage(runId: string, usage: readonly NodeUsage[]): void {
  for (const u of usage) {
    console.info('[usage]', {
      run_id: runId,
      node: u.node,
      input_tokens: u.inputTokens,
      output_tokens: u.outputTokens,
      cache_read_tokens: u.cacheReadTokens ?? 0,
      cache_write_tokens: u.cacheWriteTokens ?? 0,
    });
  }
}

/** The runs API routes, depending only on the injected interfaces. */
export function runsRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  /**
   * The structured record an interview can attribute answers to.
   *
   * The career profile is the only structured resume that exists before the
   * writer runs — `resume_text` is a blob, and structuring it would be a model
   * call `profile-ingestion` already meters as its own allowance, so spending
   * one here would charge a tailoring run for an ingestion.
   *
   * No record, or an empty one, yields nothing: the interview then offers no
   * roles, and every answer stays unplaced. That is the honest state rather than
   * a broken one — placement is what having a record buys.
   */
  async function grounding(owner: string): Promise<ResumeObject | undefined> {
    const profile = await deps.careerProfileStore.get(owner).catch(() => null);
    if (!profile || !careerProfileHasContent(profile)) return undefined;
    return profile.resume;
  }

  // POST /runs — analyze; returns the batched form. Metering gate lives here.
  r.post('/runs', async (c) => {
    const owner = await deps.owner(c);
    const parsed = CreateRunRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    const reservation = await deps.meter.reserve(owner);
    if (!reservation) return c.json({ error: 'quota_exceeded' }, 402);

    const run = await deps.runStore.create({
      owner_id: owner,
      resume_text: parsed.data.resume_text,
      job_text: parsed.data.job_text,
    });

    try {
      const { job_spec, gap_report, usage } = await deps.pipeline.analyze(
        parsed.data.resume_text,
        parsed.data.job_text,
      );
      logUsage(run.run_id, usage);
      await deps.runStore.update(run.run_id, owner, {
        job_spec,
        gap_report,
        status: 'awaiting_answers',
      });
      return c.json({
        run_id: run.run_id,
        match_score: gap_report.match_score,
        questions: deriveQuestions(
          gap_report,
          job_spec,
          await grounding(owner),
        ),
        // Projection of the spec analyze already produced — no extra LLM call.
        job: summarizeJob(job_spec),
      });
    } catch (err) {
      console.error('[runs] analyze failed:', err);
      await deps.meter.release(reservation);
      await deps.runStore
        .update(run.run_id, owner, { status: 'failed' })
        .catch(() => undefined);
      return c.json({ error: 'analyze_failed', ...devDetail(err) }, 500);
    }
  });

  // POST /runs/:id/answers — write; streams the writer over SSE.
  r.post('/runs/:id/answers', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run || !run.job_spec || !run.gap_report) {
      return c.json({ error: 'not_found' }, 404);
    }

    const parsed = SubmitAnswersRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    const jobSpec = run.job_spec;
    const gapReport = run.gap_report;
    /*
     * Re-read rather than trusted from the client. An attribution names a role,
     * and a role key the record does not hold must not survive the trip — a
     * fabricated one would otherwise reach the writer as if the candidate had
     * chosen it. `reconcileAttribution` drops what no longer resolves, so a
     * record edited mid-interview degrades the answer to unplaced instead of
     * silently pointing it at whatever now sits in that slot.
     */
    const groundingResume = await grounding(owner);
    const questions = deriveQuestions(gapReport, jobSpec, groundingResume);
    const questionById = new Map(questions.map((q) => [q.requirement_id, q]));
    const roles = questions[0]?.role_options ?? [];

    const byKey = new Map(roles.map((role) => [role.role_key, role]));
    const writerAnswers: WriterAnswer[] = parsed.data.answers.map((a) => {
      const attribution =
        a.attribution && groundingResume
          ? reconcileAttribution(a.attribution, groundingResume)
          : a.attribution;
      /*
       * Resolved once, here, and carried on the run from now on. Every later
       * reader — the writer, the cover letter, the review — needs the label
       * rather than the key, and re-resolving it later against a record the
       * owner has edited since would show them a choice they never made.
       */
      const named = attributedRoles(attribution)
        .map((key) => byKey.get(key))
        .filter((role): role is RoleOption => role !== undefined);
      return {
        requirement_id: a.requirement_id,
        question: questionById.get(a.requirement_id)?.question ?? '',
        answer: a.answer,
        attribution,
        roles: named,
      };
    });
    const storedAnswers: InterviewAnswer[] = writerAnswers.map(
      ({ requirement_id, question, answer, attribution, roles: named }) => ({
        requirement_id,
        question,
        answer,
        ...(attribution ? { attribution } : {}),
        ...(named && named.length > 0 ? { attributed_roles: [...named] } : {}),
      }),
    );

    await deps.runStore.update(run.run_id, owner, {
      status: 'writing',
      answers: storedAnswers,
    });

    return streamSSE(c, async (stream) => {
      try {
        let tailored;
        for await (const ev of deps.pipeline.write({
          resume_text: run.resume_text,
          job_spec: jobSpec,
          gap_report: gapReport,
          answers: writerAnswers,
          grounding: groundingResume,
        })) {
          if (ev.type === 'delta') {
            await stream.writeSSE({ event: 'delta', data: ev.text });
          } else {
            tailored = ev.tailored;
            logUsage(run.run_id, [ev.usage]);
          }
        }

        if (tailored) {
          await deps.runStore.update(run.run_id, owner, {
            status: 'done',
            result: tailored,
          });
          await stream.writeSSE({
            event: 'result',
            data: JSON.stringify(tailored),
          });
          /*
           * The tailored resume's match, as its own event (#27).
           *
           * Deliberately NOT folded into the `result` payload: that frame is a
           * serialized `TailoredResume`, which is the writer's MODEL-OUTPUT
           * schema. A server-computed number inside it would mean either asking
           * the model for a field it must not produce, or sending a shape that
           * no longer matches its own type.
           *
           * Sent after `result` so a client that does not know this event name
           * has already finished the run by the time it arrives — and
           * `parseSse` ignores unknown events anyway. Derived, so no LLM call.
           */
          await stream.writeSSE({
            event: 'score',
            data: String(
              scoreAfterTailoring({
                jobSpec,
                gapReport,
                answers: storedAnswers,
                stillMissing: tailored.still_missing,
              }),
            ),
          });
        } else {
          await stream.writeSSE({ event: 'error', data: 'no_result' });
        }
      } catch (err) {
        console.error('[runs] write failed:', err);
        await deps.runStore
          .update(run.run_id, owner, { status: 'failed' })
          .catch(() => undefined);
        await stream.writeSSE({
          event: 'error',
          data: devDetail(err).detail ?? 'write_failed',
        });
      }
    });
  });

  // GET /runs — owner-scoped list of the caller's runs, summaries only.
  r.get('/runs', async (c) => {
    const owner = await deps.owner(c);
    return c.json(await deps.runStore.listByOwner(owner));
  });

  // GET /runs/:id — owner-scoped status + result, never resume text.
  r.get('/runs/:id', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run) return c.json({ error: 'not_found' }, 404);
    const view: RunView = {
      run_id: run.run_id,
      status: run.status,
      // The original resume's match, and — once there is a tailored resume —
      // the tailored one's. Derived on read, so a run finished before #27
      // existed carries it too, with no migration and no backfill.
      match_score: run.gap_report?.match_score,
      match_score_after: deriveMatchScoreAfter(run),
      result: run.result,
      // Beside the result, never over it: `result.resume_object` stays exactly
      // what the writer produced, so an edit is reversible and the grounding
      // record survives. Absent until the owner designs the resume.
      presentation: run.presentation,
    };
    return c.json(view);
  });

  /*
   * PUT /runs/:id/presentation — how the owner chose to present a finished run.
   *
   * Deliberately NOT metered and deliberately making no model call: this
   * re-presents a resume the run already paid for, which is the same property
   * that makes switching template free. It is therefore not a billable endpoint
   * and does not fall under the #8 gate.
   *
   * No span is opened here. `RunStore` is already wrapped by the composition
   * root's decorator, which records the collection and operation and never an
   * argument — so there is no path by which an edit value could reach telemetry.
   */
  r.put('/runs/:id/presentation', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    // A run with no tailored resume has nothing to present. Same response for a
    // missing run, another owner's run, and an unfinished one — the endpoint
    // discloses nothing about which it was.
    if (!run?.result) return c.json({ error: 'not_found' }, 404);

    const parsed = PutPresentationRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    /*
     * Validate by applying. Any cheaper check would be a second, weaker copy of
     * the rule every reader actually runs — an overlay is only valid if it
     * yields a resume `ResumeObjectSchema` accepts.
     */
    try {
      applyPresentation(run.result.resume_object, parsed.data.edits);
    } catch {
      return c.json({ error: 'invalid_presentation' }, 400);
    }

    const presentation: ResumePresentation = {
      ...parsed.data,
      updated_at: new Date().toISOString(),
    };
    await deps.runStore.update(run.run_id, owner, { presentation });
    return c.json(presentation);
  });

  return r;
}
