import {
  requirementCoverage,
  scoreAfterTailoring,
  type RequirementCoverage,
} from './match-score.js';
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
  });
}

/**
 * How many of the posting's requirements the tailored resume evidences, for a
 * stored run — `undefined` when the run has produced no tailored resume, since
 * the figure is about that resume.
 *
 * Derived on read for the same reason as the score above: no migration, no
 * backfill, and no second copy that can drift from the run it describes.
 */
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
    target_role: record.job_spec?.title,
    match_score: record.gap_report?.match_score,
    match_score_after: deriveMatchScoreAfter(record),
    template_id: record.presentation?.template_id,
    status: record.status,
    /* No posting behind it means the candidate started from a blank page — the
       one fact the card needs to stop calling it a tailored résumé. */
    origin: record.job_text === undefined ? 'scratch' : 'tailored',
  };
}
