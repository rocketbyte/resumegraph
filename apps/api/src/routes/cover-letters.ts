import { Hono, type Context } from 'hono';
import { streamSSE } from 'hono/streaming';
import {
  CoverLetterEditSchema,
  ArchiveRequestSchema,
  careerProfileHasContent,
  postedTitle,
  GenerateLetterRequestSchema,
  LetterFromPostingRequestSchema,
  resumeObjectToText,
  type CoverLetterSummary,
  type CoverLetterView,
  type Reservation,
  ModelBusyError,
} from '@resumegraph/core';
import type { CoverLetterInput, WriterAnswer } from '@resumegraph/agents';
import type { RunsDeps } from '../composition.js';
import {
  applicationsHolding,
  linkDocumentTo,
  unlinkDocumentEverywhere,
} from './application-links.js';
import { exportSubjectPrefix } from '../export/cache.js';

/** In dev, include the error message in the response to aid debugging. */
function devDetail(err: unknown): string | undefined {
  const dev =
    process.env['CVGS_STORE'] === 'memory' ||
    process.env['CVGS_AUTH'] === 'dev';
  return dev ? (err instanceof Error ? err.message : String(err)) : undefined;
}

/** Token usage of one node, logged the way every billable route logs it. */
function logUsage(
  source: string,
  node: string,
  usage: {
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens?: number;
    cacheWriteTokens?: number;
  },
) {
  console.info('[usage]', {
    run_id: source,
    node,
    input_tokens: usage.inputTokens,
    output_tokens: usage.outputTokens,
    cache_read_tokens: usage.cacheReadTokens ?? 0,
    cache_write_tokens: usage.cacheWriteTokens ?? 0,
  });
}

/**
 * Cover-letter routes. Generation is a billable LLM endpoint, so it is metered
 * in the SAME transaction that creates the letter (reserve → generate → commit,
 * release on failure) — it is never reachable un-metered. Grounds only in the
 * source run's resume + confirmed answers, or — for a letter from a posting —
 * in the career profile; the writer never invents.
 */
export function coverLetterRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  async function linkLetterWithItsRun(
    owner: string,
    run_id: string,
    letter_id: string,
  ) {
    const holding = await applicationsHolding(deps, owner, 'resume', run_id);
    for (const app of holding) {
      await linkDocumentTo(deps, owner, app.id, 'cover_letter', letter_id);
    }
  }

  /*
   * One letter, streamed: the writer's deltas, then the saved letter. The
   * allowance was reserved before this was called — before any LLM call — and
   * is released on any failure, so a letter that was not written costs nothing.
   */
  function streamLetter(
    c: Context,
    owner: string,
    reservation: Reservation,
    prepare: () => Promise<{ input: CoverLetterInput; run_id?: string }>,
  ) {
    return streamSSE(c, async (stream) => {
      let subjectId: string | undefined;
      /*
       * Reported and audited, the allowance refunded, then told. The app holds
       * the request (a posting's text is deliberately not stored), so a retry
       * is the app sending it again.
       */
      const fail = async (err: unknown, code: string) => {
        await deps.reportFailure(err, {
          process: 'cover_letter.generate',
          ownerId: owner,
          ...(subjectId && { subjectId }),
          retry: 'resend',
        });
        await deps.meter.release(reservation).catch(
          (error: unknown) =>
            void deps.reportFailure(error, {
              process: 'meter.release',
              ownerId: owner,
            }),
        );
        await stream.writeSSE({
          event: 'error',
          data:
            err instanceof ModelBusyError
              ? 'model_busy'
              : (devDetail(err) ?? code),
        });
      };
      try {
        const { input, run_id } = await prepare();
        subjectId = run_id;
        let letter;
        for await (const ev of deps.pipeline.coverLetter(input)) {
          if (ev.type === 'delta') {
            await stream.writeSSE({ event: 'delta', data: ev.text });
          } else {
            letter = ev.letter;
            logUsage(run_id ?? 'posting', 'cover_letter_writer', ev.usage);
          }
        }

        if (letter) {
          const saved = await deps.coverLetterStore.save({
            owner_id: owner,
            ...(run_id && { run_id }),
            target_role: postedTitle(input.job_spec.title),
            letter,
          });
          /* A letter joins the applications its resume is in (#125). After the
             letter is stored: a failed link is reported, never a lost letter. */
          if (run_id) {
            await linkLetterWithItsRun(owner, run_id, saved.id).catch(
              (error: unknown) =>
                deps.reportFailure(error, {
                  process: 'cover_letter.generate',
                  step: 'link_application',
                  subjectId: saved.id,
                  ownerId: owner,
                }),
            );
          }
          await stream.writeSSE({
            event: 'result',
            data: JSON.stringify(saved),
          });
        } else {
          await fail(new Error('the writer produced no letter'), 'no_result');
        }
      } catch (err) {
        await fail(err, 'generate_failed');
      }
    });
  }

  /* An empty body is no notes: clients that never sent one still work. */
  const bodyOf = (c: Context) =>
    c.req.json().catch(() => ({}) as Record<string, never>);

  // POST /runs/:id/cover-letter — from a tailored résumé, with optional notes.
  r.post('/runs/:id/cover-letter', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    // Grounds in a completed interview: need the job spec and confirmed answers.
    if (!run || !run.job_spec || !run.answers) {
      return c.json({ error: 'not_found' }, 404);
    }
    const parsed = GenerateLetterRequestSchema.safeParse(await bodyOf(c));
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    // Metering gate: reserve BEFORE any LLM call; refuse when over the plan cap.
    const reservation = await deps.meter.reserve(owner);
    if (!reservation) return c.json({ error: 'quota_exceeded' }, 402);

    const jobSpec = run.job_spec;
    const answers: WriterAnswer[] = run.answers.map((a) => ({
      requirement_id: a.requirement_id,
      question: a.question,
      answer: a.answer,
      ...(a.attribution ? { attribution: a.attribution } : {}),
      ...(a.attributed_roles ? { roles: a.attributed_roles } : {}),
    }));

    return streamLetter(c, owner, reservation, async () => ({
      run_id: run.run_id,
      input: {
        resume_text: run.resume_text,
        job_spec: jobSpec,
        answers,
        notes: parsed.data.notes,
      },
    }));
  });

  /*
   * POST /cover-letters — from a pasted posting, grounded in the career
   * profile. The posting is read by the job analyst alone (no gap analysis:
   * a letter needs the job, not an interview), then written like any letter.
   * Neither the posting nor the notes are stored — only the letter is.
   */
  r.post('/cover-letters', async (c) => {
    const owner = await deps.owner(c);
    const parsed = LetterFromPostingRequestSchema.safeParse(await bodyOf(c));
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    // The evidence. Refused before anything is reserved or read.
    const profile = await deps.careerProfileStore.get(owner).catch(() => null);
    if (!profile || !careerProfileHasContent(profile)) {
      return c.json({ error: 'no_career_profile' }, 409);
    }

    const reservation = await deps.meter.reserve(owner);
    if (!reservation) return c.json({ error: 'quota_exceeded' }, 402);

    return streamLetter(c, owner, reservation, async () => {
      const { job_spec, usage } = await deps.pipeline.readPosting(
        parsed.data.job_text,
      );
      for (const u of usage) logUsage('posting', u.node, u);
      return {
        input: {
          resume_text: resumeObjectToText(profile.resume),
          job_spec,
          answers: [],
          notes: parsed.data.notes,
        },
      };
    });
  });

  // GET /cover-letters — owner-scoped summaries only (no letter body).
  r.get('/cover-letters', async (c) => {
    const owner = await deps.owner(c);
    const list: CoverLetterSummary[] =
      await deps.coverLetterStore.listByOwner(owner);
    return c.json(list);
  });

  // GET /cover-letters/:id — owner-scoped full letter.
  r.get('/cover-letters/:id', async (c) => {
    const owner = await deps.owner(c);
    const view: CoverLetterView | null = await deps.coverLetterStore.getById(
      owner,
      c.req.param('id'),
    );
    if (!view) return c.json({ error: 'not_found' }, 404);
    return c.json(view);
  });

  /*
   * PATCH /cover-letters/:id — the candidate's own wording.
   *
   * Typing, not writing: no model call, so no reservation and no allowance
   * spent. A letter may be revised as often as its owner likes.
   */
  r.patch('/cover-letters/:id', async (c) => {
    const owner = await deps.owner(c);
    const parsed = CoverLetterEditSchema.safeParse(await bodyOf(c));
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }
    const view = await deps.coverLetterStore.update(
      owner,
      c.req.param('id'),
      parsed.data,
    );
    /* Same answer for missing and foreign, so nothing is disclosed. */
    if (!view) return c.json({ error: 'not_found' }, 404);
    return c.json(view);
  });

  // PUT /cover-letters/:id/archive — archive or restore; nothing else changes.
  r.put('/cover-letters/:id/archive', async (c) => {
    const owner = await deps.owner(c);
    const parsed = ArchiveRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }
    const summary = await deps.coverLetterStore.setArchived(
      owner,
      c.req.param('id'),
      parsed.data.archived,
      new Date().toISOString(),
    );
    /* Same answer for missing and foreign, so nothing is disclosed. */
    if (!summary) return c.json({ error: 'not_found' }, 404);
    return c.json({ archived_at: summary.archived_at ?? null });
  });

  // DELETE /cover-letters/:id — the letter and its PDFs; its résumé is untouched.
  r.delete('/cover-letters/:id', async (c) => {
    const owner = await deps.owner(c);
    const id = c.req.param('id');
    const removed = await deps.coverLetterStore.remove(owner, id);
    if (!removed) return c.json({ error: 'not_found' }, 404);
    await deps.fileStore.deletePrefix(exportSubjectPrefix(owner, id));
    await unlinkDocumentEverywhere(deps, owner, 'cover_letter', id).catch(
      (error: unknown) =>
        deps.reportFailure(error, {
          process: 'request',
          step: 'unlink_application',
          subjectId: id,
          ownerId: owner,
        }),
    );
    return c.body(null, 204);
  });

  return r;
}
