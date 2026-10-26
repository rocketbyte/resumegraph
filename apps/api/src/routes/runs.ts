import { Hono, type Context } from 'hono';
import { streamSSE } from 'hono/streaming';
import { randomUUID } from 'node:crypto';
import {
  asResumeObject,
  applyEnrichment,
  applyPresentation,
  attributedRoles,
  harvestAnswerBullets,
  careerProfileHasContent,
  seededProvenance,
  CreateRunRequestSchema,
  deriveMatchScoreAfter,
  deriveRequirementCoverage,
  deriveRequirementOutcomes,
  ImportRunRequestSchema,
  placeholderResumeName,
  GUEST_LIMITS,
  GuestLimitError,
  importedTailoredResume,
  PutPresentationRequestSchema,
  reconcileAttribution,
  ArchiveRequestSchema,
  RenameRunRequestSchema,
  RUN_PAGE_MAX,
  resumeObjectToText,
  rolesAsGrounding,
  scoreAfterTailoring,
  SubmitAnswersRequestSchema,
  requirementsOf,
  summarizeJob,
  unclosedGaps,
  type AnswerAttribution,
  type Reservation,
  type GapReport,
  type JobSpec,
  type SubmitAnswersRequest,
  type InterviewAnswer,
  type Question,
  type ResumeObject,
  type ResumePresentation,
  type RoleOption,
  type RunFailure,
  type RunRecord,
  type RunJobView,
  type RunView,
  type TailoredResume,
  blankTailoredResume,
  ModelBusyError,
  carryFromRecord,
  presentationFromRecord,
} from '@resumegraph/core';
import {
  deriveQuestions,
  type NodeUsage,
  type WriterAnswer,
} from '@resumegraph/agents';
import type { RunsDeps } from '../composition.js';
import {
  linkDocumentTo,
  unlinkDocumentEverywhere,
} from './application-links.js';
import { callerIsGuest } from '../auth.js';
import { guestMayStartBlank } from '../metering/guest-limit.js';
import { modelBusyResponse } from './model-busy.js';
import { exportSubjectPrefix } from '../export/cache.js';

/**
 * The questions this run still has for its owner, if any.
 *
 * TWO cases, one field, because to a client they are the same thing —
 * questions whose answers would change the resume:
 *
 * 1. A waiting interview, so it can be picked up again.
 * 2. A FINISHED resume carrying gaps nobody was ever asked about. The writer
 *    reported them unevidenced and refused to invent them, which is the product
 *    working exactly as intended; leaving the candidate a list they cannot act
 *    on is not.
 *
 * `unclosedGaps` drops anything already answered, so case 2 empties out as it
 * is used rather than inviting somebody to re-answer the same question until
 * the model relents — the one loop a product that refuses to invent experience
 * must not offer.
 *
 * Derived from the stored gap report either way. No model call, so none of this
 * changes what a run costs.
 */
async function questionsStillOpen(
  run: RunRecord,
  grounding: () => Promise<ResumeObject | undefined>,
): Promise<{ questions?: Question[] }> {
  const { job_spec: jobSpec, gap_report: gapReport } = run;
  if (!jobSpec || !gapReport) return {};

  const questions = deriveQuestions(gapReport, jobSpec, await grounding());
  if (run.status === 'awaiting_answers') return { questions };
  if (run.status !== 'done' || !run.result) return {};

  const open = new Set(
    unclosedGaps({
      jobSpec,
      answers: run.answers ?? [],
      stillMissing: run.result.still_missing,
    }),
  );
  const followUps = questions.filter((q) => open.has(q.requirement_id));
  return followUps.length > 0 ? { questions: followUps } : {};
}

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

  /*
   * A tailoring run's allowance. A guest (#117) is first held to their
   * network's hourly limit and the day's guest budget, then to one tailored
   * resume for the account's lifetime — checked in the reservation's own
   * transaction.
   */
  async function reserveRun(c: Context, owner: string) {
    if (!callerIsGuest(c)) return deps.meter.reserve(owner);
    await deps.guestLimit(c, 'run');
    const reservation = await deps.meter.reserve(owner, 'run', {
      ceiling: GUEST_LIMITS.tailored_resumes,
    });
    if (!reservation) throw new GuestLimitError('run');
    return reservation;
  }

  /*
   * A run that failed is marked so, and if even that write fails it is
   * reported: a run left `writing` or `analyzing` never settles, and nobody
   * would know why.
   */
  const markFailed = (runId: string, owner: string): Promise<void> =>
    deps.runStore.update(runId, owner, { status: 'failed' }).then(
      () => undefined,
      (error: unknown) =>
        void deps.reportFailure(error, {
          process: 'run.mark_failed',
          subjectId: runId,
          ownerId: owner,
        }),
    );

  /* A read the route can do without, degraded to nothing — and reported. */
  const degraded =
    (step: string) =>
    (error: unknown): null => {
      void deps.reportFailure(error, { process: 'store.read', step });
      return null;
    };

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
    const profile = await deps.careerProfileStore
      .get(owner)
      .catch(degraded('career_profile'));
    if (!profile || !careerProfileHasContent(profile)) return undefined;
    return profile.resume;
  }

  /**
   * The roles THIS run's answers can be attributed to.
   *
   * The career record when there is one — attribution, placement and the
   * record's enrichment all key against it. Without one, the roles the analyst
   * read in the uploaded resume (#140): a first tailoring, or a guest's, then
   * asks where an answer happened like any other, and the writer places it
   * under the employer the candidate named. A run analysed before the analyst
   * named roles has none, and its answers stay unplaced as they always were.
   */
  async function runGrounding(
    owner: string,
    run: Pick<RunRecord, 'gap_report'>,
  ): Promise<ResumeObject | undefined> {
    const record = await grounding(owner);
    if (record) return record;
    const roles = run.gap_report?.roles ?? [];
    return roles.length > 0 ? rolesAsGrounding(roles) : undefined;
  }

  /*
   * POST /runs/blank — a document the candidate starts FROM SCRATCH.
   *
   * No posting, so no analyze, no interview and no writer: nothing here calls a
   * model, which is why it reserves no allowance. The metering gate exists to
   * stand in front of billable work, and putting it in front of free work would
   * charge a candidate for pressing New.
   *
   * It lands at `done` immediately because it IS done — an empty resume is a
   * complete document with nothing in it yet, and the editor is where it gets
   * filled in. Any other status would send the library card into an interview
   * that does not exist.
   *
   * Declared BEFORE `/runs/:id` would match it. `/runs/blank` and `/runs/:id`
   * are the same shape to a router, and the first registered wins.
   */
  r.post('/runs/blank', async (c) => {
    const owner = await deps.owner(c);
    // A guest starts at most three (#117); an account, as many as it likes.
    if (callerIsGuest(c) && !(await guestMayStartBlank(deps.runStore, owner))) {
      throw new GuestLimitError('blank');
    }

    /*
     * The candidate's own name, from what the product already knows: the career
     * record if they have one, else the account they signed in with. A resume
     * must carry a name — `ResumeObjectSchema` requires it — and starting from
     * scratch should not begin by asking for something already on file.
     */
    const record = await grounding(owner);
    const profile = await deps.profileStore
      .get(owner)
      .catch(degraded('profile'));
    const accountName = [profile?.first_name, profile?.last_name]
      .filter(Boolean)
      .join(' ')
      .trim();
    /*
     * With nothing on file — a guest (#117), or an account that never gave a
     * name — the document starts with a placeholder at the top of the page,
     * the first thing the candidate edits, rather than being refused.
     */
    const name =
      record?.name?.trim() ||
      accountName ||
      placeholderResumeName(profile?.locale);

    const run = await deps.runStore.create({
      owner_id: owner,
      /* No source document and no posting: this one is not tailored FROM
         anything, which is the whole of what "from scratch" means. */
      resume_text: '',
    });
    const updated = await deps.runStore.update(run.run_id, owner, {
      status: 'done',
      result: blankTailoredResume(name),
    });

    return c.json({ run_id: updated.run_id }, 201);
  });

  /*
   * POST /runs/import — a document built from a resume the candidate already has.
   *
   * Registered before `/runs/:id` for the reason `/runs/blank` records: a
   * literal segment and a parameter are the same shape to the router, and the
   * first registered wins.
   *
   * This COMPOSES what exists rather than adding anything. The file was handled
   * by `POST /intake/resume`, which stored the original owner-scoped and pulled
   * the text out of the PDF; `profile_structurer` turns that text into a
   * `ResumeObject` on the extractor tier under a prompt that forbids rewriting.
   * The only new thing here is the order they run in.
   *
   * METERED as a `source_addition` — the same "hand us a document and we
   * extract it" work the career record already charges for, at the same one
   * call. Reserved BEFORE the model call and released if it fails, so a failed
   * import costs the candidate nothing. Independent of the tailoring allowance
   * by construction: the meter keeps the two counters apart, so exhausting
   * imports cannot eat the resumes a plan advertises.
   */
  r.post('/runs/import', async (c) => {
    const owner = await deps.owner(c);
    const parsed = ImportRunRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    /*
     * Reserved before the call, refused before anything is spent. The #8 gate:
     * this endpoint is billable, so the cap is enforced in front of the model
     * rather than reported after it.
     */
    const reservation = await deps.meter.reserve(owner, 'source_addition');
    if (!reservation) {
      return c.json(
        { error: 'quota_exceeded', allowance: 'source_additions' },
        429,
      );
    }

    let structured;
    try {
      structured = await deps.profileStructurer(parsed.data.resume_text);
    } catch (err) {
      /* Nothing was produced, so nothing is owed. The app still holds the
         text, so a retry is the app sending it again. */
      const reference = await deps.reportFailure(err, {
        process: 'run.import',
        step: 'structure',
        ownerId: owner,
        retry: 'resend',
      });
      await deps.meter.release(reservation);
      return (
        modelBusyResponse(c, err, reference ? { reference } : {}) ??
        c.json(
          { error: 'extraction_failed', ...(reference && { reference }) },
          502,
        )
      );
    }

    /*
     * A name, always.
     *
     * `ResumeObjectSchema` requires one, and the structurer usually finds it —
     * but a resume whose name is an image, or a file that was mostly unreadable,
     * can come back with it blank. The fallbacks are the ones `/runs/blank`
     * uses, ending in the same placeholder the candidate edits.
     */
    let resume = structured.resume;
    if (!resume.name.trim()) {
      const record = await grounding(owner);
      const profile = await deps.profileStore
        .get(owner)
        .catch(degraded('profile'));
      const fallback =
        record?.name?.trim() ||
        [profile?.first_name, profile?.last_name]
          .filter(Boolean)
          .join(' ')
          .trim() ||
        placeholderResumeName(profile?.locale);
      resume = { ...resume, name: fallback };
    }

    /*
     * `resume_text` is the source document, stored exactly as it is for a
     * tailored run — and NO `job_text`, which is what makes the document's
     * origin `scratch`. It was written for no posting, so it has no job spec,
     * no gap report and no match score: one absence, not four.
     */
    const run = await deps.runStore.create({
      owner_id: owner,
      resume_text: parsed.data.resume_text,
    });
    const updated = await deps.runStore.update(run.run_id, owner, {
      status: 'done',
      result: importedTailoredResume(resume),
    });

    return c.json({ run_id: updated.run_id }, 201);
  });

  /*
   * DELETE /runs/:id — the candidate drops one of their own documents.
   *
   * `204` whether or not it existed, and whether or not it was theirs: the
   * response discloses nothing about which, the reasoning the other run routes
   * and `DELETE /career-profile` already record. The store answers the
   * ownership question itself — every read there is owner-scoped, and a delete
   * by id alone would be the one operation that took the caller's word for
   * whose document it was.
   *
   * A HARD delete. A run holds the candidate's resume text and their interview
   * answers, both personal data, so "delete this document" has to mean the
   * record is gone rather than hidden. Hiding is what a `drop` edit does INSIDE
   * a document, where the match score and the requirement audit are derived
   * against what the writer produced; nothing is derived against a run once the
   * run itself is gone.
   *
   * The cover letters written from it go too. A letter is grounded in this
   * run's resume and answers, so its text carries the same personal data —
   * keeping it would leave that content under a job the candidate can no longer
   * see, and leave the letters screen offering a letter for a resume that is
   * not there. Letters FIRST: if that fails the run stays, and the candidate
   * can press delete again. The other order can strand letters with no document
   * to reach them from.
   */
  r.delete('/runs/:id', async (c) => {
    const owner = await deps.owner(c);
    const id = c.req.param('id');
    const letters = await deps.coverLetterStore.removeByRun(owner, id);
    /* Rendered PDFs are derived personal data: they go with what they were
       rendered from (`data-retention`, #28). Before the run, for the same reason
       the letters are: a failure leaves the run, and delete can be pressed again. */
    await Promise.all(
      [...letters, id].map((subject) =>
        deps.fileStore.deletePrefix(exportSubjectPrefix(owner, subject)),
      ),
    );
    // Every language it was translated to is the same resume, and goes with it.
    await deps.resumeVersionStore.removeByRun(id, owner);
    // A shared link stops working with the resume it published (#142).
    await deps.sharedResumeStore.removeByRun(owner, id);
    await deps.runStore.remove(id, owner);
    /* No application may still point at what was deleted (#125). */
    await Promise.all([
      unlinkDocumentEverywhere(deps, owner, 'resume', id),
      ...letters.map((letter) =>
        unlinkDocumentEverywhere(deps, owner, 'cover_letter', letter),
      ),
    ]).catch((error: unknown) =>
      deps.reportFailure(error, {
        process: 'request',
        step: 'unlink_application',
        subjectId: id,
        ownerId: owner,
      }),
    );
    return c.body(null, 204);
  });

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
      const { job_spec, gap_report, usage } = await deps.pipeline.analyze(
        resumeText,
        jobText,
      );
      logUsage(run.run_id, usage);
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
          await runGrounding(owner, { gap_report }),
        ),
        // Projection of the spec analyze already produced — no extra LLM call.
        job: summarizeJob(job_spec),
        // Every requirement with its evidence (#139): the same projection
        // discipline, and never the report's quoted resume proof.
        requirements: requirementsOf(job_spec, gap_report),
      });
    } catch (err) {
      const reference = await deps.reportFailure(err, {
        process: 'run.analyze',
        subjectId: run.run_id,
        ownerId: owner,
        retry: 'server',
      });
      await deps.meter.release(reservation).catch(
        (error: unknown) =>
          void deps.reportFailure(error, {
            process: 'meter.release',
            subjectId: run.run_id,
            ownerId: owner,
          }),
      );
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
          ...devDetail(err),
        },
        500,
      );
    }
  }

  /**
   * Where a failed run stopped. The step is read from the run itself — a run
   * with a gap report got past analysis — so it holds even when the audit
   * record is missing or expired; the record only adds the report's reference.
   */
  async function failureOf(owner: string, run: RunRecord): Promise<RunFailure> {
    const step = run.gap_report ? 'write' : 'analyze';
    const record = await deps.failureLog
      .latestOpen(owner, run.run_id, [
        step === 'write' ? 'run.write' : 'run.analyze',
      ])
      .catch(degraded('failure_log'));
    return {
      step,
      ...(record?.sentry_event_id && { reference: record.sentry_event_id }),
    };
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
      return c.json({ error: 'not_found' }, 404);
    }
    const jobText = parsed.data.job_text ?? application?.posting_text;
    if (!jobText?.trim()) return c.json({ error: 'no_posting' }, 400);

    const record = await grounding(owner);
    const resumeText =
      parsed.data.resume_text ??
      (record ? resumeObjectToText(record) : undefined);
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

  /**
   * Fold what the interview learned into the career record.
   *
   * Runs AFTER the tailored resume is stored and streamed, and swallows its own
   * failures: the candidate came for a resume, they have one, and a record that
   * missed one run is repaired by the next. A run must never fail because a
   * second aggregate was busy.
   *
   * Costs no model call. The bullets are the writer's own sentences, addressed
   * by the placements it already declared, and duplication is refused by a
   * normalized comparison against the one role each bullet belongs to.
   */
  async function enrichRecord(
    owner: string,
    runId: string,
    tailored: TailoredResume,
    answers: readonly WriterAnswer[],
    ctx: { grounding?: ResumeObject; label?: string },
  ): Promise<void> {
    try {
      const profile = await deps.careerProfileStore.get(owner);
      const now = new Date().toISOString();
      const source = {
        id: randomUUID(),
        kind: 'run' as const,
        label: ctx.label ?? `Interview on ${now.slice(0, 10)}`,
        ref: runId,
        added_at: now,
      };

      /*
       * No record yet, or one that says nothing: the resume just generated
       * BECOMES the record, exactly as written.
       *
       * There is nothing to merge against, so there is no plan, no conflict and
       * no review — the same reasoning `POST /career-profile/sources` uses for a
       * first source, and it costs no model call because this resume is already
       * structured.
       *
       * Worth knowing what is being kept: a tailored resume is shaped by the
       * posting it was written for — the headline mirrors that job title and the
       * summary argues for it. Seeding from it verbatim is the product decision,
       * and the record is editable afterwards.
       */
      if (!profile || !careerProfileHasContent(profile)) {
        await deps.careerProfileStore.put(
          {
            owner_id: owner,
            resume: asResumeObject(tailored.resume_object),
            sources: [...(profile?.sources ?? []), source],
            provenance: seededProvenance(
              asResumeObject(tailored.resume_object),
              source.id,
            ),
            evidence: profile?.evidence ?? [],
          },
          profile?.version ?? 0,
        );
        console.info('[enrich]', { run_id: runId, created: true });
        return;
      }

      if (!ctx.grounding) return;
      const attributions = new Map<string, AnswerAttribution | undefined>(
        answers.map((a) => [a.requirement_id, a.attribution]),
      );
      const harvested = harvestAnswerBullets(
        asResumeObject(tailored.resume_object),
        tailored.answer_placements,
        attributions,
        ctx.grounding,
      );
      if (harvested.length === 0) return;
      const result = applyEnrichment(profile, harvested, source);
      if (result.added.length === 0) return;

      const written = await deps.careerProfileStore.put(
        {
          owner_id: owner,
          resume: result.profile.resume,
          sources: result.profile.sources,
          provenance: result.profile.provenance,
          evidence: result.profile.evidence,
        },
        profile.version,
      );

      // Counts only. Never a bullet, an employer, or a requirement.
      console.info('[enrich]', {
        run_id: runId,
        added: result.added.length,
        duplicates: result.duplicates.length,
        unplaced: result.unplaced.length,
        conflict: !written.ok,
      });
    } catch (err) {
      await deps.reportFailure(err, {
        process: 'run.enrich',
        subjectId: runId,
        ownerId: owner,
      });
    }
  }

  /**
   * The rewrite, streamed over SSE, from a run that has been analyzed.
   *
   * `requested` is what this request adds; everything the run already holds is
   * merged under it, so an empty list rewrites from the stored answers alone —
   * which is what a retry is. `enrichAll` hands the career record every answer
   * rather than only this request's: a retry's answers never reached it, and
   * enrichment skips the ones it already has.
   */
  async function rewrite(
    c: Context,
    owner: string,
    run: RunRecord,
    jobSpec: JobSpec,
    gapReport: GapReport,
    requested: SubmitAnswersRequest['answers'],
    enrichAll: boolean,
  ): Promise<Response> {
    /*
     * Re-read rather than trusted from the client. An attribution names a role,
     * and a role key the record does not hold must not survive the trip — a
     * fabricated one would otherwise reach the writer as if the candidate had
     * chosen it. `reconcileAttribution` drops what no longer resolves, so a
     * record edited mid-interview degrades the answer to unplaced instead of
     * silently pointing it at whatever now sits in that slot.
     */
    const groundingResume = await runGrounding(owner, run);
    const questions = deriveQuestions(gapReport, jobSpec, groundingResume);
    const questionById = new Map(questions.map((q) => [q.requirement_id, q]));
    const roles = questions[0]?.role_options ?? [];

    const byKey = new Map(roles.map((role) => [role.role_key, role]));
    const writerAnswers: WriterAnswer[] = requested.map((a) => {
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

    /*
     * MERGED onto what the run already holds, keyed by requirement.
     *
     * A replace was right while this endpoint only ever ended a fresh
     * interview: there was nothing stored to lose. It stops being right the
     * moment a candidate answers a follow-up about a gap, because answers never
     * round-trip through the client — they are PII and no response carries them
     * — so the client physically cannot resend the original batch. Replacing
     * would quietly drop every answer from the first interview and re-run the
     * writer with less to work from than it had the first time.
     *
     * For a fresh interview there are no stored answers, so a merge IS a
     * replace and nothing about that path changes.
     */
    const mergedAnswers = [...(run.answers ?? [])];
    for (const answer of storedAnswers) {
      const at = mergedAnswers.findIndex(
        (a) => a.requirement_id === answer.requirement_id,
      );
      if (at === -1) mergedAnswers.push(answer);
      else mergedAnswers[at] = answer;
    }

    /* The same set the writer receives, in the shape it takes. Rebuilt from
       the merged record rather than from this request, so an answer stored by
       an earlier interview reaches the writer with its attribution intact. */
    const mergedWriterAnswers: WriterAnswer[] = mergedAnswers.map((a) => ({
      requirement_id: a.requirement_id,
      question: a.question,
      answer: a.answer,
      ...(a.attribution ? { attribution: a.attribution } : {}),
      ...(a.attributed_roles ? { roles: [...a.attributed_roles] } : {}),
    }));

    await deps.runStore.update(run.run_id, owner, {
      status: 'writing',
      answers: mergedAnswers,
    });

    return streamSSE(c, async (stream) => {
      /* Reported, audited for retry, and the run marked failed — then told. */
      const fail = async (err: unknown, code: string) => {
        await deps.reportFailure(err, {
          process: 'run.write',
          subjectId: run.run_id,
          ownerId: owner,
          retry: 'server',
        });
        await markFailed(run.run_id, owner);
        await stream.writeSSE({
          event: 'error',
          data:
            err instanceof ModelBusyError
              ? 'model_busy'
              : (devDetail(err).detail ?? code),
        });
      };
      try {
        let tailored: TailoredResume | undefined;
        let carriedPresentation: ResumePresentation | undefined;
        for await (const ev of deps.pipeline.write({
          resume_text: run.resume_text,
          job_spec: jobSpec,
          gap_report: gapReport,
          /* Everything the run knows, not only what this request carried:
             a follow-up about one gap must not cost the resume the answers
             that produced it. */
          answers: mergedWriterAnswers,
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
          /*
           * A resume written FROM the career record keeps what the writer
           * cannot express of it: the person's contact details and links, and
           * the sections they wrote themselves. Deterministic, after the model,
           * and composing nothing — see `carryFromRecord`. The sections arrive
           * as the editor's own additions, so they are editable like any other,
           * and are only seeded when the candidate has not designed this
           * document yet.
           */
          if (run.resume_source === 'career_profile' && groundingResume) {
            const carried = carryFromRecord(groundingResume, tailored);
            tailored = carried.result;
            if (!run.presentation && carried.edits.length > 0) {
              carriedPresentation = presentationFromRecord(
                carried.edits,
                new Date(),
              );
            }
          }
          await deps.runStore.update(run.run_id, owner, {
            status: 'done',
            result: tailored,
            ...(carriedPresentation && { presentation: carriedPresentation }),
          });
          await deps.resolveFailure(owner, run.run_id, 'run.write');

          // The record hears what the interview learned. After the result is
          // stored, so a failure here costs the candidate nothing.
          await enrichRecord(
            owner,
            run.run_id,
            tailored,
            enrichAll ? mergedWriterAnswers : writerAnswers,
            {
              grounding: groundingResume,
              label: run.job_spec?.title,
            },
          );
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
              /* The number a reload derives: every answer the run holds,
                 and the words that reached the page. */
              scoreAfterTailoring({
                jobSpec,
                gapReport,
                answers: mergedAnswers,
                stillMissing: tailored.still_missing,
                tailoredText: resumeObjectToText(
                  asResumeObject(tailored.resume_object),
                ),
              }),
            ),
          });
        } else {
          // Left as `writing`, this run would never settle.
          await fail(new Error('the writer produced no result'), 'no_result');
        }
      } catch (err) {
        await fail(err, 'write_failed');
      }
    });
  }

  /*
   * POST /runs/:id/retry — resume a failed run from the step that failed,
   * from what the run stores and nothing the client sends.
   *
   * A failed analysis is analyzed again and draws the allowance again: the
   * failed attempt's was refunded, so a success costs exactly one. A failed
   * rewrite streams the rewrite from every stored answer and draws nothing —
   * the allowance was spent at analysis — so it counts against the rewrite
   * limit instead.
   */
  r.post('/runs/:id/retry', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run) return c.json({ error: 'not_found' }, 404);
    if (run.status !== 'failed' || run.job_text === undefined) {
      return c.json({ error: 'not_failed' }, 409);
    }

    if (run.job_spec && run.gap_report) {
      await deps.rateLimit(owner, 'rewrite');
      return rewrite(c, owner, run, run.job_spec, run.gap_report, [], true);
    }

    const reservation = await reserveRun(c, owner);
    if (!reservation) return c.json({ error: 'quota_exceeded' }, 402);
    await deps.runStore.update(run.run_id, owner, { status: 'analyzing' });
    return analyze(c, owner, run, run.resume_text, run.job_text, reservation);
  });

  // POST /runs/:id/answers — write; streams the writer over SSE.
  r.post('/runs/:id/answers', async (c) => {
    const owner = await deps.owner(c);
    await deps.rateLimit(owner, 'rewrite');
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

  // GET /runs — owner-scoped list of the caller's runs, summaries only.
  /*
   * GET /runs — the owner's summaries, newest first. With `?limit=` it answers
   * one page, `{ items, next_cursor }`; without, the whole array, as it always
   * has. Either way it reads stored summaries, never the documents.
   */
  r.get('/runs', async (c) => {
    const owner = await deps.owner(c);
    const limit = c.req.query('limit');
    if (limit === undefined) {
      return c.json(await deps.runStore.listByOwner(owner));
    }
    const size = Number(limit);
    if (!Number.isInteger(size) || size < 1 || size > RUN_PAGE_MAX) {
      return c.json({ error: 'invalid_request' }, 400);
    }
    return c.json(
      await deps.runStore.listPageByOwner(owner, {
        limit: size,
        cursor: c.req.query('cursor'),
      }),
    );
  });

  // GET /runs/:id — owner-scoped status + result, never resume text.
  r.get('/runs/:id', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run) return c.json({ error: 'not_found' }, 404);
    const coverage = deriveRequirementCoverage(run);
    /*
     * Computed here rather than inside the literal below, because narrowing
     * `run.job_spec` does not survive into a closure and the alternative was
     * asserting it away.
     */
    const openQuestions = await questionsStillOpen(run, () =>
      runGrounding(owner, run),
    );
    const failure =
      run.status === 'failed' ? await failureOf(owner, run) : undefined;
    const view: RunView = {
      run_id: run.run_id,
      status: run.status,
      ...(failure && { failure }),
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
      // When this run last moved. The candidate holding ten of these is asking
      // which one is current, and only the record could answer that.
      updated_at: run.updated_at,
      /* And when it was made, which is what an unnamed document started from a
         blank page is titled by. Without it this screen would have to title
         such a document from `updated_at` and rename it on every edit. */
      created_at: run.created_at,
      /*
       * What the resume was built against, for ANY run whose posting was
       * parsed.
       *
       * This used to be sent only alongside a waiting interview, which left the
       * finished-resume screen unable to name the job it was tailored for — the
       * one place the answer matters most. It describes the POSTING, so
       * widening it exposes no personal data.
       */
      ...(run.job_spec ? { job: summarizeJob(run.job_spec) } : {}),
      /*
       * Where this document came from, stated rather than left to be inferred
       * from the absence of `job` above. The two say the same thing today, and
       * one of them says it on purpose.
       */
      origin: run.job_text === undefined ? 'scratch' : 'tailored',
      /*
       * The name its owner gave it. Spread rather than assigned, so a document
       * that has not been named sends no key at all — absent is what every
       * surface reads as "derive the title from the origin", and a present
       * `undefined` would be a second way of saying it.
       */
      ...(run.name ? { name: run.name } : {}),
      /*
       * Requirement coverage, derived on read from the audit the run already
       * stored — no model call, and every finished run carries it without a
       * backfill. Absent until there is a tailored resume to describe.
       */
      ...(coverage
        ? {
            requirements_total: coverage.total,
            requirements_evidenced: coverage.evidenced,
          }
        : {}),
      /*
       * The questions this run still has for the candidate.
       *
       * TWO cases, one field, because to the client they are the same thing —
       * questions whose answers would change the resume:
       *
       * 1. A waiting interview, picked up again.
       * 2. A FINISHED resume with gaps nobody was ever asked about. The writer
       *    reported them unevidenced and refused to invent them, which is the
       *    product working; leaving the candidate a list they cannot act on is
       *    not. `unclosedGaps` excludes anything already answered, so the offer
       *    empties out instead of inviting somebody to re-answer until the
       *    model relents.
       *
       * Derived either way — `deriveQuestions` reads the stored gap report and
       * costs no model call — so this adds nothing to the price of a run.
       */
      ...openQuestions,
    };
    return c.json(view);
  });

  /*
   * GET /runs/:id/job — the posting this run was tailored against.
   *
   * SEPARATE from `GET /runs/:id` on purpose. The preview, the editor and the
   * interview all fetch the run; a posting is unbounded free text, and every
   * one of those fetches would otherwise carry it and throw it away. This is
   * fetched when somebody actually opens the posting.
   *
   * Owner-scoped through the same `runStore.get` as every other run read, and
   * a run owned by somebody else is indistinguishable from one that does not
   * exist. A document started from a blank page has no posting, and says so
   * rather than answering with an empty one.
   *
   * Makes NO model call and meters NOTHING: the posting, the job spec and the
   * audit are already stored, and the outcomes are a pure derivation over them.
   * It is therefore not a billable endpoint and does not fall under the #8 gate.
   *
   * No span is opened here. `RunStore` is already wrapped by the composition
   * root's decorator, which records the collection and the operation and never
   * an argument — so there is no path by which posting text, a requirement or a
   * keyword could reach telemetry.
   */
  r.get('/runs/:id/job', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run) return c.json({ error: 'not_found' }, 404);
    /*
     * `job_text` is what makes a run tailored — `origin` is derived from its
     * absence — so a run without one has no posting to show. 404 rather than an
     * empty body: there is no posting resource here, and an empty string would
     * render as a blank dialog that looks like a failure.
     */
    if (run.job_text === undefined) return c.json({ error: 'no_posting' }, 404);

    /*
     * Outcomes are derived from the audit, so a run whose posting was never
     * analyzed — one still in `analyzing` — has none. The posting itself is
     * still worth showing, so this reads as "nothing marked yet" rather than as
     * an error.
     */
    const outcomes = deriveRequirementOutcomes(run) ?? [];
    const view: RunJobView = {
      run_id: run.run_id,
      text: run.job_text,
      title: run.job_spec?.title ?? '',
      company: run.job_spec?.company ?? '',
      seniority: run.job_spec?.seniority ?? '',
      requirements: outcomes.map((o) => ({
        requirement_id: o.requirement_id,
        // Empty when the audit scored an id the spec does not carry. The
        // outcome still counts — it simply has nothing to show or mark.
        text: o.requirement?.text ?? '',
        priority: o.requirement?.priority ?? 'nice_to_have',
        keywords: o.requirement?.keywords ?? [],
        evidence: o.evidence,
        covered: o.covered,
      })),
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
      applyPresentation(
        asResumeObject(run.result.resume_object),
        parsed.data.edits,
      );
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

  /*
   * PUT /runs/:id/name — the candidate titles one of their own documents.
   *
   * A NAMED SUB-RESOURCE, mirroring `/presentation` above, rather than a
   * `PATCH /runs/:id`. The run record is otherwise written by the pipeline, and
   * a general partial update would invite a client to write `status`, `result`
   * or `gap_report`; it would then need a field allowlist to be the thing this
   * route already is by construction. One field is reachable because one field
   * is addressed.
   *
   * Offered for a run in ANY status, unlike the presentation route, which needs
   * a finished resume to present. A document waiting on an interview is still a
   * document in the library, and it is the one a candidate is most likely to
   * want to tell apart from its neighbours.
   *
   * Neither metered nor model-calling — naming is typing — so it does not fall
   * under the #8 gate.
   *
   * No span is opened here, which is what keeps the name out of telemetry: the
   * composition root's decorator wraps `RunStore` and records the collection and
   * the operation, never an argument. There is no path by which the text the
   * candidate typed reaches a trace or an error report.
   */
  r.put('/runs/:id/name', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    /* Same answer for a run that is missing and a run that is somebody else's,
       so the endpoint discloses nothing about which it was. */
    if (!run) return c.json({ error: 'not_found' }, 404);

    const parsed = RenameRunRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    /*
     * Nothing is written on a rejection. The parse happens after the ownership
     * check and before the update, so an over-long name leaves the document
     * exactly as it was rather than half-renamed.
     *
     * The issues go back the way every other route here returns them. They
     * describe the CONSTRAINT that failed — a length, a character class — and
     * never echo the submitted text, so a refusal cannot carry the name into a
     * log by way of an error body.
     */
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    /*
     * An empty name CLEARS. `undefined` removes the stored field, which is what
     * returns the document to its derived title — storing `''` would leave a
     * name that is present and blank, and every surface would then have to
     * decide for itself whether that counts as named.
     */
    const name = parsed.data.name === '' ? undefined : parsed.data.name;
    const updated = await deps.runStore.update(run.run_id, owner, { name });
    return c.json({ name: updated.name ?? null });
  });

  /**
   * Archive a document, or restore it. Hides it from the library's default
   * view and touches nothing else — the resume, its posting, its answers and
   * its letters stay exactly as they were. Idempotent: archiving twice keeps
   * the first date.
   */
  r.put('/runs/:id/archive', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run) return c.json({ error: 'not_found' }, 404);

    const parsed = ArchiveRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    const archived_at = parsed.data.archived
      ? (run.archived_at ?? new Date().toISOString())
      : undefined;
    const updated = await deps.runStore.update(run.run_id, owner, {
      archived_at,
    });
    return c.json({ archived_at: updated.archived_at ?? null });
  });

  return r;
}
