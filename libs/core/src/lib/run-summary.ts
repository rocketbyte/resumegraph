import {
  requirementCoverage,
  requirementOutcomes,
  scoreAfterTailoring,
  type RequirementCoverage,
  type RequirementOutcome,
} from './match-score.js';
import { postedTitle } from './job.js';
import { asResumeObject } from '@resumekit/schema';
import { resumeObjectToText } from './resume-text.js';
import type { RunRecord } from './ports/run-store.js';
import type { RunSummary } from './runs-contract.js';

/**
 * The tailored resume's match for a stored run, or `undefined` when the run has
 * not produced one.
 *
 * DERIVED on read, never stored (`tailored-match-score`, #27). Two things follow
 * from that and both are the point: every run finished before this existed is
 * scored with no migration and no backfill, and the number can never disagree
 * with the run data it summarizes, because there is no second copy of it to go
 * stale.
 */
export function deriveMatchScoreAfter(record: RunRecord): number | undefined {
  if (!record.result || !record.gap_report || !record.job_spec)
    return undefined;
  return scoreAfterTailoring({
    jobSpec: record.job_spec,
    gapReport: record.gap_report,
    answers: record.answers ?? [],
    stillMissing: record.result.still_missing,
    tailoredText: tailoredTextOf(record.result),
  });
}

/** The written resume as text, for the keyword check the score makes. */
function tailoredTextOf(result: NonNullable<RunRecord['result']>): string {
  return resumeObjectToText(asResumeObject(result.resume_object));
}

/**
 * How many of the posting's requirements the tailored resume evidences, for a
 * stored run — `undefined` when the run has produced no tailored resume, since
 * the figure is about that resume.
 *
 * Derived on read for the same reason as the score above: no migration, no
 * backfill, and no second copy that can drift from the run it describes.
 */
/**
 * What the run concluded about each of the posting's requirements, for a stored
 * run — `undefined` when the run has no posting or was never audited, since
 * there are then no requirements to report on.
 *
 * Unlike the coverage count above, this is NOT gated on a tailored resume
 * existing. A run still awaiting answers has a posting and an audit, and the
 * candidate deciding what else to tell us is the one who most needs to see what
 * the posting asked for. It passes `tailored` instead, so such a run credits
 * only what the ORIGINAL resume proved and never banks an answer against a
 * resume nothing has written yet.
 *
 * Derived on read like everything else here: no migration, no backfill, and no
 * second copy to drift from the run it describes.
 */
export function deriveRequirementOutcomes(
  record: RunRecord,
): RequirementOutcome[] | undefined {
  if (!record.gap_report || !record.job_spec) return undefined;
  return requirementOutcomes({
    jobSpec: record.job_spec,
    gapReport: record.gap_report,
    answers: record.answers ?? [],
    stillMissing: record.result?.still_missing ?? [],
    ...(record.result && { tailoredText: tailoredTextOf(record.result) }),
    tailored: Boolean(record.result),
  });
}

export function deriveRequirementCoverage(
  record: RunRecord,
): RequirementCoverage | undefined {
  if (!record.result || !record.gap_report || !record.job_spec)
    return undefined;
  return requirementCoverage({
    jobSpec: record.job_spec,
    gapReport: record.gap_report,
    answers: record.answers ?? [],
    stillMissing: record.result.still_missing,
    tailoredText: tailoredTextOf(record.result),
  });
}

/**
 * Project a stored run down to its PII-free summary (id, created_at, target
 * role, match scores, template, status) — deliberately omitting resume text and
 * answers so a listing can never widen PII exposure. Used by every `RunStore`
 * adapter's `listByOwner`. Lives outside the ports barrel, which stays
 * interfaces-only.
 *
 * `template_id` is projected here rather than in each adapter for the reason
 * this helper exists at all: a listing's shape is decided once, so an adapter
 * cannot quietly answer with more than the summary allows.
 */
export function toRunSummary(record: RunRecord): RunSummary {
  return {
    run_id: record.run_id,
    created_at: record.created_at,
    target_role: postedTitle(record.job_spec?.title),
    match_score: record.gap_report?.match_score,
    match_score_after: deriveMatchScoreAfter(record),
    template_id: record.presentation?.template_id,
    status: record.status,
    /* No posting behind it means the candidate started from a blank page — the
       one fact the card needs to stop calling it a tailored resume. */
    origin: record.job_text === undefined ? 'scratch' : 'tailored',
    /*
     * The name its owner gave it, and the first CANDIDATE-AUTHORED field a
     * summary has ever carried.
     *
     * Everything else here is an id, an enum, a date or a number, and the
     * summary-only guarantee has until now been kept by the shape of the data
     * rather than by anyone's care. This field is free text, so it is kept by
     * care: bounded by `DocumentNameSchema`, deleted with the record it titles,
     * and excluded from telemetry at the composition root.
     *
     * A listing cannot show a title it is not given, which is the whole reason
     * this crosses. It does NOT widen what the guarantee protects: no resume
     * text, no interview answers, no edits.
     */
    name: record.name,
    archived_at: record.archived_at,
    unattended: record.unattended,
    job_label: record.job_label,
  };
}

/**
 * What to call a document — the ONE decision, made once.
 *
 * A name if the candidate gave one. Otherwise the title its origin implies:
 * the posting's role for a tailored document, and a dated title for one started
 * from a blank page, because "Untitled resume" repeated down a grid is three
 * documents a candidate cannot tell apart.
 *
 * The date is FORMATTED BY THE CALLER. `libs/core` is framework-free and knows
 * nothing about the viewer's locale or timezone, and a title formatted where it
 * is stored would freeze one server's idea of both into the candidate's data —
 * which the Spanish locale could then never translate. The caller passes the
 * formatter it already has.
 *
 * The tailored fallback keeps its old wording for a run whose posting parsed
 * without a title: such a run really was tailored, and the only honest thing to
 * say about it is that, not a date it shares with nothing.
 */
export function documentTitle(
  summary: Pick<
    RunSummary,
    'name' | 'target_role' | 'origin' | 'created_at' | 'job_label'
  >,
  formatDate: (iso: string) => string,
): string {
  if (summary.name) return summary.name;
  if (summary.target_role) return summary.target_role;
  /* Written in the background (#171): the job it is for, until the posting's
     own title is known. */
  if (summary.job_label) return summary.job_label;
  return summary.origin === 'scratch'
    ? `Resume — ${formatDate(summary.created_at)}`
    : 'Tailored resume';
}

/**
 * A run as a listing serves it: its stored summary plus `updated_at`, which a
 * store keeps beside the summary rather than in it, since every autosave moves
 * it and the stored summary is rewritten only when a listing would change — and
 * whether its included letter is unused, read beside it for the same reason.
 */
export function listedSummary(record: RunRecord): RunSummary {
  return {
    ...toRunSummary(record),
    updated_at: record.updated_at,
    ...(letterIncluded(record) && { letter_included: true }),
  };
}

/** Whether the letter a credit includes with this resume is still to be written (#183). */
export function letterIncluded(
  record: Pick<RunRecord, 'funded_by' | 'included_letter_used'>,
): boolean {
  return record.funded_by === 'credit' && !record.included_letter_used;
}

/** Whether the writing this run's allowance paid for is still to be asked for (#183). */
export function firstWritingDue(
  record: Pick<RunRecord, 'status' | 'first_writing_used'>,
): boolean {
  return record.status === 'awaiting_answers' && !record.first_writing_used;
}
