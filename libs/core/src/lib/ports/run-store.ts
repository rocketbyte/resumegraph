import type { JobSpec } from '../job.js';
import type { GapReport } from '../gap.js';
import type { TailoredResume } from '../tailoring.js';
import type { InterviewAnswer, PersonalData } from '../pii.js';
import type { RunSummary } from '../runs-contract.js';

export type RunStatus =
  | 'analyzing'
  | 'awaiting_answers'
  | 'writing'
  | 'done'
  | 'failed';

/**
 * The server-side state that carries between the two API calls, keyed by
 * `run_id`. Holds the full resume (PII) so it never round-trips through the
 * client.
 *
 * @pii `resume_text`, `answers`, and `result` carry personal data.
 */
export interface RunRecord {
  run_id: string;
  owner_id: string;
  resume_text: PersonalData<string>;
  job_text: string;
  status: RunStatus;
  job_spec?: JobSpec;
  gap_report?: GapReport;
  answers?: InterviewAnswer[];
  result?: TailoredResume;
  created_at: string;
  updated_at: string;
}

export interface CreateRunInput {
  owner_id: string;
  resume_text: PersonalData<string>;
  job_text: string;
}

/**
 * Persistence for runs. Every read is owner-scoped: a run is retrievable only by
 * its owner, so `get`/`update` require the `owner_id` and yield nothing for a
 * mismatch.
 */
export interface RunStore {
  create(input: CreateRunInput): Promise<RunRecord>;
  /** Returns null when the run does not exist OR is owned by another user. */
  get(run_id: string, owner_id: string): Promise<RunRecord | null>;
  update(
    run_id: string,
    owner_id: string,
    patch: Partial<Omit<RunRecord, 'run_id' | 'owner_id' | 'created_at'>>,
  ): Promise<RunRecord>;
  /**
   * Owner-scoped list of the caller's runs as summaries, newest first. Returns
   * only summary fields — never resume text or answers — so a listing cannot
   * widen PII exposure. The projection helper is `toRunSummary` in `@cvgs/core`.
   */
  listByOwner(owner_id: string): Promise<RunSummary[]>;
}
