import type { RunRecord } from './ports/run-store.js';
import type { RunSummary } from './runs-contract.js';

/**
 * Project a stored run down to its PII-free summary (id, created_at, target
 * role, match score, status) — deliberately omitting resume text and answers so
 * a listing can never widen PII exposure. Used by every `RunStore` adapter's
 * `listByOwner`. Lives outside the ports barrel, which stays interfaces-only.
 */
export function toRunSummary(record: RunRecord): RunSummary {
  return {
    run_id: record.run_id,
    created_at: record.created_at,
    target_role: record.job_spec?.title,
    match_score: record.gap_report?.match_score,
    status: record.status,
  };
}
