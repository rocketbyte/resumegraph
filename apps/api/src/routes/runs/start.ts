import { Hono } from 'hono';
import {
  ImportRunRequestSchema,
  placeholderResumeName,
  GuestLimitError,
  importedTailoredResume,
  blankTailoredResume,
} from '@resumegraph/core';
import type { ApiDeps } from '../../composition.js';
import { callerIsGuest } from '../../auth.js';
import { guestMayStartBlank } from '../../metering/guest-limit.js';
import { modelBusyResponse } from '../model-busy.js';
import { invalidRequest, readBody } from '../http.js';
import { releaseReservation } from '../../metering/release.js';
import { logFailedUsage, logUsage } from '../../usage-log.js';
import type { RunContext } from './context.js';

/** Documents not tailored to a posting: started blank, or imported from a resume the candidate has. */
export function registerStartRoutes(
  r: Hono,
  deps: ApiDeps,
  ctx: RunContext,
): void {
  const { degraded, grounding } = ctx;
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
    const parsed = await readBody(c, ImportRunRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);

    await deps.rateLimit(owner, 'source_add');

    /*
     * Reserved before the call, refused before anything is spent. The #8 gate:
     * this endpoint is billable, so the cap is enforced in front of the model
     * rather than reported after it.
     */
    const reservation = await deps.meter.reserve(owner, 'source_addition');
    if (!reservation) {
      return c.json(
        { error: 'quota_exceeded', allowance: 'source_additions' },
        402,
      );
    }

    let structured;
    try {
      structured = await deps.profileStructurer(parsed.data.resume_text);
      logUsage({ owner }, 'profile_structurer', structured.usage);
    } catch (err) {
      logFailedUsage({ owner }, err);
      /* Nothing was produced, so nothing is owed. The app still holds the
         text, so a retry is the app sending it again. */
      const reference = await deps.reportFailure(err, {
        process: 'run.import',
        step: 'structure',
        ownerId: owner,
        retry: 'resend',
      });
      await releaseReservation(deps, reservation, { ownerId: owner });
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
}
