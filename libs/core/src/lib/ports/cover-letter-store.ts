import type {
  CoverLetter,
  CoverLetterSummary,
  CoverLetterView,
} from '../cover-letter.js';

/** Input to persist a generated cover letter (the store assigns id + created_at). */
export interface SaveCoverLetterInput {
  owner_id: string;
  run_id: string;
  target_role?: string;
  letter: CoverLetter;
}

/**
 * Persistence for generated cover letters. Owner-scoped: reads require the
 * `owner_id` and yield nothing for a mismatch. Introduced by the `cover-letter`
 * capability (#18); retention/deletion of the collection is owned by #19.
 *
 * @pii the stored `letter` restates the candidate's experience — personal data.
 */
export interface CoverLetterStore {
  save(input: SaveCoverLetterInput): Promise<CoverLetterView>;
  /** Returns null when the letter does not exist OR is owned by another user. */
  getById(owner_id: string, id: string): Promise<CoverLetterView | null>;
  /** Owner-scoped summaries (no letter body), newest first. */
  listByOwner(owner_id: string): Promise<CoverLetterSummary[]>;

  /**
   * Hard-delete every letter written from one run.
   *
   * A cover letter is grounded in a run's résumé and the answers behind it, so
   * its text carries the same personal data the run does. Deleting the document
   * and leaving the letter would keep that content under a job the candidate
   * can no longer see, and would leave the letters screen offering a letter for
   * a résumé that is gone.
   */
  removeByRun(owner_id: string, run_id: string): Promise<void>;
}
