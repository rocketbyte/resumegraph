import { Hono } from 'hono';
import {
  isStorablePhoto,
  asResumeObject,
  applyPresentation,
  PutPresentationRequestSchema,
  ArchiveRequestSchema,
  RenameRunRequestSchema,
  type ResumePresentation,
} from '@resumegraph/core';
import type { ApiDeps } from '../../composition.js';
import { unlinkDocumentEverywhere } from '../application-links.js';
import { exportSubjectPrefix } from '../../export/cache.js';
import { invalidRequest, readBody, notFound } from '../http.js';
import type { RunContext } from './context.js';

/** The owner's changes to a document: delete it, present it, name it, archive it. None calls a model. */
export function registerEditRoutes(
  r: Hono,
  deps: ApiDeps,
  _ctx: RunContext,
): void {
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
    /* Every language it was translated to is the same resume, and goes with
       it; a shared link stops working with the resume it published (#142).
       Independent of each other, and both before the run itself. */
    await Promise.all([
      deps.resumeVersionStore.removeByRun(id, owner),
      deps.sharedResumeStore.removeByRun(owner, id),
    ]);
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
    if (!run?.result) return notFound(c);

    const parsed = await readBody(c, PutPresentationRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);

    /* Inline only (`resume-photo`): an address would be fetched by the PDF
       renderer, wherever the client pointed it. */
    if (parsed.data.photo !== undefined && !isStorablePhoto(parsed.data.photo))
      return c.json({ error: 'invalid_presentation' }, 400);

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
    if (!run) return notFound(c);

    const parsed = await readBody(c, RenameRunRequestSchema);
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
    if (!parsed.success) return invalidRequest(c, parsed.error);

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
    if (!run) return notFound(c);

    const parsed = await readBody(c, ArchiveRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);

    const archived_at = parsed.data.archived
      ? (run.archived_at ?? new Date().toISOString())
      : undefined;
    const updated = await deps.runStore.update(run.run_id, owner, {
      archived_at,
    });
    return c.json({ archived_at: updated.archived_at ?? null });
  });
}
