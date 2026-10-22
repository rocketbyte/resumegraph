import { Hono } from 'hono';
import { randomUUID } from 'node:crypto';
import {
  AddSourceRequestSchema,
  shownResume,
  ApplyMergeRequestSchema,
  UnsupportedMediaTypeError,
  applyMergePlan,
  findConflicts,
  seededProvenance,
  pendingMergeExpiry,
  summarizeMerge,
  type CareerProfile,
  type MergeProposal,
  type PendingMerge,
  type ProfileSource,
  type ResumeObject,
} from '@resumegraph/core';
import { InvalidMergePlanError } from '@resumegraph/agents';
import type { RunsDeps } from '../composition.js';
import { modelBusyResponse } from './model-busy.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB, as resume intake

/** The proposal, as the candidate sees it — counts and conflicts, no resumes. */
function toProposal(merge: PendingMerge): MergeProposal {
  return {
    merge_id: merge.id,
    summary: summarizeMerge(
      merge.plan,
      merge.incoming,
      merge.conflicts,
      merge.existing,
    ),
    conflicts: merge.conflicts,
    source_label: merge.source.label,
    expires_at: merge.expires_at,
  };
}

/**
 * Folding a resume into the career record (`profile-ingestion`, #41).
 *
 * This is the only surface in the career-profile feature that spends tokens, and
 * the shape of it is mostly about spending as few as the task actually requires:
 * a run source needs **no** structuring call because its resume is already
 * structured, and the deterministic matcher settles most re-uploads with **no**
 * merge call either.
 *
 * The metering gate binds here. A reservation is taken before any model call and
 * released when the work fails — against the **career-record allowance**, never
 * the tailoring one, because a plan that advertises a number of tailored resumes
 * has to deliver that number regardless of what was folded in.
 */
export function profileSourceRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  r.post('/career-profile/sources', async (c) => {
    const owner = await deps.owner(c);
    await deps.rateLimit(owner, 'source_add');
    const parsed = AddSourceRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    /*
     * No record yet is a FIRST SOURCE, not an error.
     *
     * This used to 409, which made the record's only possible beginning a
     * hand-typed name — and since no surface can add a job by hand, a new record
     * was a blank page with no way forward. There is nothing to merge against
     * when nothing exists, so the first source simply becomes the record: no
     * plan, no conflicts, no review to sit through, and no `profile_merger`
     * call. From a finished run it costs no model call at all, because that
     * resume is already structured.
     */
    const profile = await deps.careerProfileStore.get(owner);

    /*
     * Resolve the source BEFORE reserving. A request naming a run the caller does
     * not own must not consume an allowance on its way to a 404 — the same
     * ordering `POST /runs` uses for a request it is going to refuse.
     */
    let incomingText: string | null = null;
    let incoming: ResumeObject | null = null;
    let source: ProfileSource;

    if ('run_id' in parsed.data) {
      const run = await deps.runStore.get(parsed.data.run_id, owner);
      // Same response for a missing run, another owner's, and an unfinished one.
      if (!run?.result) return c.json({ error: 'not_found' }, 404);
      /*
       * The resume as its owner SEES it — every edit applied, unfinished
       * entries left out — not the writer's draft underneath. An email typed
       * into the editor, a language added, a section written: all of it is
       * what "add this resume" means. Already structured, so this path makes
       * NO structuring call.
       */
      try {
        incoming = shownResume(run.result, run.presentation);
      } catch {
        // What remains is not a resume (no name): nothing to add.
        return c.json({ error: 'invalid_resume' }, 400);
      }
      source = {
        id: randomUUID(),
        kind: 'run',
        label:
          run.job_spec?.title ??
          `Resume from ${new Date(run.created_at).toLocaleDateString()}`,
        ref: run.run_id,
        added_at: new Date().toISOString(),
      };
    } else if ('resume_text' in parsed.data) {
      incomingText = parsed.data.resume_text;
      source = {
        id: randomUUID(),
        kind: 'upload',
        label: 'Pasted resume',
        added_at: new Date().toISOString(),
      };
    } else {
      const bytes = new Uint8Array(Buffer.from(parsed.data.data, 'base64'));
      if (bytes.byteLength > MAX_UPLOAD_BYTES) {
        return c.json({ error: 'payload_too_large' }, 413);
      }
      try {
        incomingText = await deps.extractor.extractText(
          bytes,
          parsed.data.content_type,
        );
      } catch (err) {
        if (err instanceof UnsupportedMediaTypeError) {
          return c.json({ error: 'unsupported_media_type' }, 415);
        }
        const reference = await deps.reportFailure(err, {
          process: 'profile.source_add',
          step: 'extract',
          subjectId: `upload:${randomUUID()}`,
          ownerId: owner,
          retry: 'resend',
        });
        return c.json(
          { error: 'extraction_failed', ...(reference && { reference }) },
          502,
        );
      }
      source = {
        id: randomUUID(),
        kind: 'upload',
        label: parsed.data.filename ?? 'Uploaded resume',
        added_at: new Date().toISOString(),
      };
    }

    // The gate: before any model call, against its own allowance.
    const reservation = await deps.meter.reserve(owner, 'source_addition');
    if (!reservation) {
      return c.json(
        { error: 'quota_exceeded', allowance: 'source_additions' },
        402,
      );
    }

    try {
      if (!incoming) {
        const structured = await deps.profileStructurer(incomingText as string);
        logUsage(owner, 'profile_structurer', structured.usage);
        incoming = structured.resume;
      }

      if (!profile) {
        /*
         * Seeded, not merged. Every field of a record built from one source is
         * supported by that source, so provenance names it for each section
         * that actually carries content — an empty section attributed to a
         * document it does not appear in would be a claim about nothing.
         */
        const seeded = await deps.careerProfileStore.put(
          {
            owner_id: owner,
            resume: incoming,
            sources: [source],
            provenance: seededProvenance(incoming, source.id),
            evidence: [],
          },
          0,
        );
        if (!seeded.ok) {
          // Another tab created the record between the read and the write. The
          // allowance is returned and the caller re-adds against the record that
          // now exists, which is the merge path.
          await deps.meter.release(reservation);
          return c.json(
            { error: 'conflict', current_version: seeded.current.version },
            409,
          );
        }
        return c.json(seeded.profile, 201);
      }

      const decision = await deps.profileMerger({
        existing: profile.resume,
        incoming,
      });
      if (decision.usage) logUsage(owner, 'profile_merger', decision.usage);

      const conflicts = findConflicts(decision.plan, profile.resume, incoming);
      const now = new Date();
      const merge = await deps.pendingMergeStore.create({
        id: randomUUID(),
        owner_id: owner,
        base_version: profile.version,
        existing: profile.resume,
        incoming,
        plan: decision.plan,
        conflicts,
        source,
        created_at: now.toISOString(),
        expires_at: pendingMergeExpiry(now),
      });

      // Proposed, not applied. The record is unchanged until the candidate says so.
      return c.json(toProposal(merge));
    } catch (err) {
      /*
       * Reported with the step, never with what the model said: an
       * `InvalidMergePlanError` names an identifier it was not given.
       */
      const reference = await deps.reportFailure(err, {
        process: 'profile.source_add',
        step: err instanceof InvalidMergePlanError ? 'merge' : 'structure',
        ...(source.ref && { subjectId: source.ref }),
        ownerId: owner,
        retry: 'resend',
      });
      await deps.meter.release(reservation).catch(
        (error: unknown) =>
          void deps.reportFailure(error, {
            process: 'meter.release',
            ownerId: owner,
          }),
      );
      return (
        modelBusyResponse(c, err, reference ? { reference } : {}) ??
        c.json({ error: 'merge_failed', ...(reference && { reference }) }, 500)
      );
    }
  });

  r.get('/career-profile/merges/:id', async (c) => {
    const owner = await deps.owner(c);
    const merge = await deps.pendingMergeStore.get(c.req.param('id'), owner);
    if (!merge) return c.json({ error: 'not_found' }, 404);
    return c.json(toProposal(merge));
  });

  r.post('/career-profile/merges/:id/apply', async (c) => {
    const owner = await deps.owner(c);
    const merge = await deps.pendingMergeStore.get(c.req.param('id'), owner);
    if (!merge) return c.json({ error: 'not_found' }, 404);

    const parsed = ApplyMergeRequestSchema.safeParse(
      await c.req.json().catch(() => ({ resolutions: [] })),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    const profile = await deps.careerProfileStore.get(owner);
    if (!profile) return c.json({ error: 'not_found' }, 404);

    /*
     * Refused when the record moved since the proposal was worked out.
     *
     * Not merely a lost-update concern: the plan addresses entries POSITIONALLY
     * within the snapshot it was computed against, so applying it to a record
     * whose entries have since moved would silently re-target every decision in
     * it. The candidate re-adds the source against the current record — which
     * costs an allowance, and is the honest price of not corrupting their career.
     */
    if (merge.base_version !== profile.version) {
      await deps.pendingMergeStore.remove(merge.id, owner);
      return c.json(
        { error: 'conflict', current_version: profile.version },
        409,
      );
    }

    const { resume, touched } = applyMergePlan(
      profile.resume,
      merge.incoming,
      merge.plan,
      parsed.data.resolutions,
    );

    const result = await deps.careerProfileStore.put(
      {
        owner_id: owner,
        resume,
        sources: [...profile.sources, merge.source],
        // Every entry this source now also supports carries it, so a fact from
        // two documents names both rather than only the one that introduced it.
        provenance: withSource(profile, touched, merge.source.id),
        evidence: profile.evidence,
      },
      profile.version,
    );

    if (!result.ok) {
      return c.json(
        { error: 'conflict', current_version: result.current.version },
        409,
      );
    }

    await deps.pendingMergeStore.remove(merge.id, owner);
    return c.json(result.profile);
  });

  r.delete('/career-profile/merges/:id', async (c) => {
    const owner = await deps.owner(c);
    await deps.pendingMergeStore.remove(c.req.param('id'), owner);
    return c.body(null, 204);
  });

  return r;
}

/** Attribute every touched entry to the new source, keeping what was there. */
function withSource(
  profile: CareerProfile,
  touched: readonly string[],
  sourceId: string,
): CareerProfile['provenance'] {
  const next = profile.provenance.map((p) => ({
    ...p,
    source_ids: [...p.source_ids],
  }));
  for (const path of touched) {
    const found = next.find((p) => p.path === path);
    if (!found) next.push({ path, source_ids: [sourceId] });
    else if (!found.source_ids.includes(sourceId))
      found.source_ids.push(sourceId);
  }
  return next;
}

/**
 * Per-call token usage, so this path has the same cost signal a run has.
 *
 * Counts only — never resume text, never an entry title, never a matching
 * decision. The uid is the only identifier, as `sentry-observability` (#24) set.
 */
function logUsage(
  owner: string,
  node: string,
  usage: { inputTokens: number; outputTokens: number },
): void {
  console.info('[usage]', {
    owner,
    node,
    input_tokens: usage.inputTokens,
    output_tokens: usage.outputTokens,
  });
}
