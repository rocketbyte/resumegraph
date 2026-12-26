import { Hono, type Context } from 'hono';
import {
  CreateRunRequestSchema,
  resumeObjectToText,
  SubmitAnswersRequestSchema,
  UnattendedRunRequestSchema,
  requirementsOf,
  summarizeJob,
  type Reservation,
  type RunRecord,
} from '@resumegraph/core';
import { deriveQuestions } from '@resumegraph/agents';
import type { ApiDeps } from '../../composition.js';
import { linkDocumentTo } from '../application-links.js';
import { modelBusyResponse } from '../model-busy.js';
import { invalidRequest, readBody, notFound } from '../http.js';
import { releaseReservation } from '../../metering/release.js';
import { logFailedUsage, logUsage } from '../../usage-log.js';
import { devDetail } from '../../runtime.js';
import { hasRoles, type RunContext } from './context.js';
import { runWriter } from './write.js';

/**
 * The paid path: a run analyzed against a posting (the #8 metering gate is
 * here), the interview's answers written into a resume, and a failed run
 * retried from the step that failed.
 */
export function registerTailorRoutes(
  r: Hono,
  deps: ApiDeps,
  ctx: RunContext,
): void {
  const { reserveRun, markFailed, grounding, rolesInReport } = ctx;
  const { rewrite, writeUnattended } = runWriter(deps, ctx);

  /**
   * The analysis of a run that exists, answered with the batched form. The
   * allowance was reserved by the caller and is refunded here on failure, so a
   * run that was not analyzed costs nothing — and a retry reserves again.
   */
  async function analyze(
    c: Context,
    owner: string,
    run: RunRecord,
    resumeText: string,
    jobText: string,
    reservation: Reservation,
  ): Promise<Response> {
    try {
      const record = await grounding(owner);
      const { job_spec, gap_report, usage } = await deps.pipeline.analyze(
        resumeText,
        jobText,
        { rolesKnown: hasRoles(record) },
      );
      for (const u of usage) logUsage({ run_id: run.run_id }, u.node, u);
      await deps.runStore.update(run.run_id, owner, {
        job_spec,
        gap_report,
        status: 'awaiting_answers',
      });
      await deps.resolveFailure(owner, run.run_id, 'run.analyze');
      return c.json({
        run_id: run.run_id,
        match_score: gap_report.match_score,
        questions: deriveQuestions(
          gap_report,
          job_spec,
          hasRoles(record) ? record : rolesInReport(gap_report),
        ),
        // Projection of the spec analyze already produced — no extra LLM call.
        job: summarizeJob(job_spec),
        // Every requirement with its evidence (#139): the same projection
        // discipline, and never the report's quoted resume proof.
        requirements: requirementsOf(job_spec, gap_report),
      });
    } catch (err) {
      return analysisFailed(c, owner, run, reservation, err);
    }
  }

  /**
   * A failed analysis: reported, audited for retry, the allowance refunded —
   * a run that was not analyzed costs nothing — and the run marked failed.
   */
  async function analysisFailed(
    c: Context,
    owner: string,
    run: RunRecord,
    reservation: Reservation,
    err: unknown,
  ): Promise<Response> {
    logFailedUsage({ run_id: run.run_id }, err);
    const reference = await deps.reportFailure(err, {
      process: 'run.analyze',
      subjectId: run.run_id,
      ownerId: owner,
      retry: 'server',
    });
    await releaseReservation(deps, reservation, {
      ownerId: owner,
      subjectId: run.run_id,
    });
    await markFailed(run.run_id, owner);
    const busy = modelBusyResponse(c, err, {
      run_id: run.run_id,
      ...(reference && { reference }),
    });
    if (busy) return busy;
    return c.json(
      {
        error: 'analyze_failed',
        // The run exists, failed, and can be retried: the app needs its id.
        run_id: run.run_id,
        ...(reference && { reference }),
        detail: devDetail(err),
      },
      500,
    );
  }

  // POST /runs — analyze; returns the batched form. Metering gate lives here.
  r.post('/runs', async (c) => {
    const owner = await deps.owner(c);
    const parsed = await readBody(c, CreateRunRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);

    /*
     * What this run is tailored FROM.
     *
     * A supplied document wins. With none, the career record is the source —
     * no file to find, and no extraction call, because the record is already
     * structured. Resolved BEFORE reserving so a request that cannot be
     * answered does not spend an allowance on its way to a refusal, the
     * ordering `POST /career-profile/sources` already uses.
     */
    /*
     * The posting: the request's own text, else the saved posting of the
     * application it names (#125) — read here, server-side, so a posting the
     * candidate already pasted is never round-tripped through the client.
     * Resolved before reserving, like the resume source below.
     */
    const applicationId = parsed.data.application_id;
    const application = applicationId
      ? await deps.applicationStore.get(owner, applicationId)
      : null;
    if (applicationId && !application) {
      return notFound(c);
    }
    const jobText = parsed.data.job_text ?? application?.posting_text;
    if (!jobText?.trim()) return c.json({ error: 'no_posting' }, 400);

    /* The record is read only when it is the source: a supplied document
       never needs it, and analysis reads it again for the questions. */
    let resumeText = parsed.data.resume_text;
    if (resumeText === undefined) {
      const record = await grounding(owner);
      resumeText = record ? resumeObjectToText(record) : undefined;
    }
    if (!resumeText) {
      return c.json({ error: 'no_resume_source' }, 400);
    }

    const reservation = await reserveRun(c, owner);
    if (!reservation) return c.json({ error: 'quota_exceeded' }, 402);

    const run = await deps.runStore.create({
      owner_id: owner,
      resume_text: resumeText,
      job_text: jobText,
      ...(parsed.data.resume_text === undefined && {
        resume_source: 'career_profile' as const,
      }),
      funded_by: reservation.source,
    });
    if (application) {
      /* After the run exists: a failed link must not fail the run. Tracking
         the run again later is idempotent and repairs it. */
      await linkDocumentTo(
        deps,
        owner,
        application.id,
        'resume',
        run.run_id,
      ).catch((error: unknown) =>
        deps.reportFailure(error, {
          process: 'run.analyze',
          step: 'link_application',
          subjectId: run.run_id,
          ownerId: owner,
        }),
      );
    }
    return analyze(c, owner, run, resumeText, jobText, reservation);
  });

  /*
   * POST /runs/unattended — the browser extension's one click (#171): a resume
   * tailored to an application's saved posting FROM THE CAREER RECORD, analyzed
   * and written in this one request with no interview, and stored where the
   * app lists it. Its owner is not watching, so the run says so (`unattended`,
   * `job_label`) and the app tells them when it settles.
   *
   * The same metering as the app's path: one tailoring reserved here and
   * refunded if the analysis fails, the writer under the rewrite limit. Nothing
   * is spent when there is no record to write from (`no_resume_source` — the
   * extension then opens the app's own flow) or when a resume for this job is
   * already being written in the background (answered with that run).
   */
  r.post('/runs/unattended', async (c) => {
    const owner = await deps.owner(c);
    const parsed = await readBody(c, UnattendedRunRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);

    const application = await deps.applicationStore.get(
      owner,
      parsed.data.application_id,
    );
    if (!application) return notFound(c);
    const jobText = application.posting_text;
    if (!jobText?.trim()) return c.json({ error: 'no_posting' }, 400);

    const record = await grounding(owner);
    const resumeText = record ? resumeObjectToText(record) : undefined;
    if (!resumeText) return c.json({ error: 'no_resume_source' }, 400);

    /* A second click while the first is still writing: the same run, not a
       second charge. Ten minutes bounds a run that never settled. */
    const since = Date.now() - 10 * 60_000;
    for (const doc of application.documents ?? []) {
      if (doc.kind !== 'resume') continue;
      const linked = await deps.runStore.get(doc.id, owner);
      if (
        linked?.unattended &&
        (linked.status === 'analyzing' || linked.status === 'writing') &&
        Date.parse(linked.created_at) > since
      ) {
        return c.json({ run_id: linked.run_id, status: linked.status }, 202);
      }
    }

    await deps.rateLimit(owner, 'rewrite');
    const reservation = await reserveRun(c, owner);
    if (!reservation) return c.json({ error: 'quota_exceeded' }, 402);

    const label = [application.title, application.company]
      .filter(Boolean)
      .join(' · ')
      .slice(0, 200);
    const run = await deps.runStore.create({
      owner_id: owner,
      resume_text: resumeText,
      job_text: jobText,
      resume_source: 'career_profile',
      funded_by: reservation.source,
      unattended: true,
      ...(label && { job_label: label }),
    });
    await linkDocumentTo(
      deps,
      owner,
      application.id,
      'resume',
      run.run_id,
    ).catch((error: unknown) =>
      deps.reportFailure(error, {
        process: 'run.analyze',
        step: 'link_application',
        subjectId: run.run_id,
        ownerId: owner,
      }),
    );

    let analyzed: RunRecord;
    try {
      const { job_spec, gap_report, usage } = await deps.pipeline.analyze(
        resumeText,
        jobText,
        { rolesKnown: true },
      );
      for (const u of usage) logUsage({ run_id: run.run_id }, u.node, u);
      analyzed = await deps.runStore.update(run.run_id, owner, {
        job_spec,
        gap_report,
      });
      await deps.resolveFailure(owner, run.run_id, 'run.analyze');
    } catch (err) {
      return analysisFailed(c, owner, run, reservation, err);
    }

    const written = await writeUnattended(
      owner,
      analyzed,
      analyzed.job_spec!,
      analyzed.gap_report!,
    );
    if ('error' in written) {
      const busy = modelBusyResponse(c, written.error, { run_id: run.run_id });
      if (busy) return busy;
      return c.json({ error: 'write_failed', run_id: run.run_id }, 500);
    }
    return c.json({
      run_id: run.run_id,
      status: 'done' as const,
      match_score: written.score,
    });
  });

  /*
   * POST /runs/:id/retry — resume a failed run from the step that failed,
   * from what the run stores and nothing the client sends.
   *
   * A failed analysis is analyzed again and draws the allowance again: the
   * failed attempt's was refunded, so a success costs exactly one. A failed
   * rewrite streams the rewrite from every stored answer and draws nothing —
   * the allowance was spent at analysis — so it counts against the rewrite
   * limits instead.
   */
  r.post('/runs/:id/retry', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run) return notFound(c);
    if (run.status !== 'failed' || run.job_text === undefined) {
      return c.json({ error: 'not_failed' }, 409);
    }

    if (run.job_spec && run.gap_report) {
      await deps.rateLimit(owner, 'rewrite');
      await deps.rateLimit(owner, 'rewrite_again');
      return rewrite(c, owner, run, run.job_spec, run.gap_report, [], true);
    }

    const reservation = await reserveRun(c, owner);
    if (!reservation) return c.json({ error: 'quota_exceeded' }, 402);
    /* The retry drew again, maybe from another bucket (the grant spent, a
       credit bought since): the run is paid for by what paid this time. */
    await deps.runStore.update(run.run_id, owner, {
      status: 'analyzing',
      funded_by: reservation.source,
    });
    return analyze(c, owner, run, run.resume_text, run.job_text, reservation);
  });

  // POST /runs/:id/answers — write; streams the writer over SSE.
  r.post('/runs/:id/answers', async (c) => {
    const owner = await deps.owner(c);
    await deps.rateLimit(owner, 'rewrite');
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run || !run.job_spec || !run.gap_report) {
      return notFound(c);
    }

    const parsed = await readBody(c, SubmitAnswersRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);
    /* The allowance pays for one writing. Any other — a follow-up, or the same
       answers sent again — counts towards the day's limit. Claimed rather than
       read, so answers sent many times at once are not all the first. */
    if (!(await deps.runStore.claimFirstWriting(run.run_id, owner))) {
      await deps.rateLimit(owner, 'rewrite_again');
    }
    return rewrite(
      c,
      owner,
      run,
      run.job_spec,
      run.gap_report,
      parsed.data.answers,
      false,
    );
  });
}
