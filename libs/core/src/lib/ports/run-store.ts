import type { JobSpec } from '../job.js';
import type { GapReport } from '../gap.js';
import type { TailoredResume } from '../tailoring.js';
import type { InterviewAnswer, PersonalData } from '../pii.js';
import type { RunSummary, RunSummaryPage } from '../runs-contract.js';
import type { ResumePresentation } from '@resumekit/schema';
import type { LanguageCode } from '../translation.js';
import type { ReservationSource } from '../plans.js';

export type RunStatus =
  'analyzing' | 'awaiting_answers' | 'writing' | 'done' | 'failed';

/**
 * The server-side state that carries between the two API calls, keyed by
 * `run_id`. Holds the full resume (PII) so it never round-trips through the
 * client.
 *
 * @pii `resume_text`, `answers`, `result`, `presentation.edits`, and the
 * candidate-authored `name` carry personal data. The presentation lives here rather than in a collection of its
 * own so it shares this record's owner scope, retention, and deletion.
 */
export interface RunRecord {
  run_id: string;
  owner_id: string;
  resume_text: PersonalData<string>;
  /**
   * The posting this run was tailored against.
   *
   * Absent on a document the candidate started FROM SCRATCH: there is no
   * posting, which is why such a document has no job spec, no gap report and no
   * match score either. Every one of those is derived against a job, so the
   * absence is one fact and not four.
   */
  job_text?: string;
  /**
   * The name the candidate gave this document.
   *
   * Absent until they name one, and absent is not "untitled": the title is
   * derived from the run's origin then — see `documentTitle`. Free text they
   * authored, so it is personal data and is deleted with this record by the
   * same `delete` below that removes everything else here.
   */
  name?: string;
  /**
   * What the resume was tailored FROM, when it was the career record rather
   * than a document the candidate supplied. After the writer, a run written
   * from the record keeps the record's contact details, links and
   * candidate-only sections (`carryFromRecord`). Absent: a supplied document.
   */
  resume_source?: 'career_profile';
  /**
   * Which bucket paid for this resume's tailoring: the free plan's one-time
   * `grant`, a paid plan's monthly `allowance`, or a purchased `credit`
   * (`resume-watermark`, #169). Decides whether its files carry the brand mark
   * (`exportWatermarks`). Absent on a document started from scratch — nothing
   * was drawn — and on runs tailored before it was kept. An id-free scalar, not
   * personal data.
   */
  funded_by?: ReservationSource;
  /**
   * The cover letter included with the credit that paid for this resume has
   * been written, or is being written (#183). Absent: it is still to come, when
   * `funded_by` is `credit`. Set and cleared only by `claimIncludedLetter` and
   * `returnIncludedLetter`.
   */
  included_letter_used?: true;
  /**
   * The one writing the allowance paid for has been asked for (#183): any other
   * counts towards the daily rewrite limit. Set only by `claimFirstWriting`.
   */
  first_writing_used?: true;
  /**
   * Written without an interview, in the background, from the career record —
   * the browser extension's one-click tailoring (#171). Its owner was not
   * watching, so the app tells them when it settles.
   */
  unattended?: true;
  /**
   * The job it is for, as the tracker names it ("Role at Company"), so a
   * notice can say which resume is being written before the posting is
   * analyzed. The application's title and company, not the candidate's data.
   */
  job_label?: string;
  /**
   * The language the resume is in, once known (#100). Set when the resume is
   * translated, or when a translation names the language it came from.
   */
  content_language?: LanguageCode;
  /**
   * When its owner put it away. Hides it from the library's default view and
   * changes nothing else; absent means it is not archived.
   */
  archived_at?: string;
  status: RunStatus;
  job_spec?: JobSpec;
  gap_report?: GapReport;
  answers?: InterviewAnswer[];
  result?: TailoredResume;
  /** How the owner chose to present `result`. Absent until they design it. */
  presentation?: ResumePresentation;
  created_at: string;
  updated_at: string;
}

export interface CreateRunInput {
  owner_id: string;
  resume_text: PersonalData<string>;
  /** Set when the text is the career record rendered, not a supplied document. */
  resume_source?: 'career_profile';
  /** Absent for a document started from scratch — see {@link RunRecord}. */
  job_text?: string;
  /** The bucket the run's reservation drew from — see {@link RunRecord}. */
  funded_by?: ReservationSource;
  /** Written in the background — see {@link RunRecord}. */
  unattended?: true;
  /** The job it is for — see {@link RunRecord}. */
  job_label?: string;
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
   * widen PII exposure. The projection helper is `toRunSummary` in `@resumegraph/core`.
   */
  listByOwner(owner_id: string): Promise<RunSummary[]>;

  /**
   * One page of the same listing, newest first. `cursor` is the `next_cursor`
   * of the previous page; it is opaque to callers.
   */
  listPageByOwner(
    owner_id: string,
    page: { limit: number; cursor?: string },
  ): Promise<RunSummaryPage>;

  /**
   * Hard-delete one run. Owner-scoped like every other read here, and a no-op
   * for a run that does not exist or belongs to somebody else.
   *
   * A run holds the candidate's resume text and their interview answers, both
   * of which are personal data — so "delete this document" has to mean the
   * record is gone, not hidden. Hidden is what a `drop` edit does INSIDE a
   * document, where the match score and the requirement audit are derived
   * against what the writer produced and would otherwise describe a document
   * that no longer exists. Nothing is derived against a run once the run is
   * gone, so here there is nothing to preserve.
   */
  remove(run_id: string, owner_id: string): Promise<void>;

  /** Hard-delete every run the owner has; yields how many. Account deletion only. */
  removeAllForOwner(owner_id: string): Promise<number>;

  /**
   * Take the cover letter included with the credit that paid for this run
   * (#183). Atomic: however many ask at once, one is told yes. No for a run no
   * credit paid for, or whose letter is taken, or that `owner_id` does not own.
   */
  claimIncludedLetter(run_id: string, owner_id: string): Promise<boolean>;
  /** Give it back: the letter it was taken for was not written, or was paid for otherwise. */
  returnIncludedLetter(run_id: string, owner_id: string): Promise<void>;

  /**
   * Take the one writing this run's allowance paid for (#183). Atomic: however
   * many ask at once, one is told yes. No for a run that is not waiting for its
   * answers, or whose writing is taken, or that `owner_id` does not own.
   */
  claimFirstWriting(run_id: string, owner_id: string): Promise<boolean>;

  /**
   * Move one document from `from_owner` to `to_owner` — a guest's work claimed
   * by the account they signed in to (#117). Owner-checked: a document `from_owner`
   * does not own is left alone and reported as not moved.
   */
  reassignOwner(
    run_id: string,
    from_owner: string,
    to_owner: string,
  ): Promise<boolean>;
}
