import { scoreAfterTailoring } from './match-score.js';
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
 * Project a stored run down to its PII-free summary (id, created_at, target
 * role, match scores, status) — deliberately omitting resume text and answers so
 * a listing can never widen PII exposure. Used by every `RunStore` adapter's
 * `listByOwner`. Lives outside the ports barrel, which stays interfaces-only.
 */
export function toRunSummary(record: RunRecord): RunSummary {
  return {
    run_id: record.run_id,
    created_at: record.created_at,
    target_role: record.job_spec?.title,
    match_score: record.gap_report?.match_score,
    match_score_after: deriveMatchScoreAfter(record),
    status: record.status,
  };
}
