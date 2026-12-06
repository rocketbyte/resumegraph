import type { SharedResume } from '../sharing.js';

/**
 * Shared copies of resumes (`public-resume-link`, #142). Owner-scoped on every
 * owner read; `getByLink` and `countView` are the only reads by link, and they
 * serve the public page.
 *
 * @pii a copy holds the resume its owner published.
 */
export interface SharedResumeStore {
  /** The copy behind a link, or null when there is none. */
  getByLink(link_id: string): Promise<SharedResume | null>;
  /** The run's copy; null when missing OR another owner's. */
  getByRun(owner_id: string, run_id: string): Promise<SharedResume | null>;
  /** Write the copy whole (create or replace). */
  put(share: SharedResume): Promise<void>;
  /** Every copy the owner has. */
  listByOwner(owner_id: string): Promise<SharedResume[]>;
  /** Count one view; false when the link does not exist. */
  countView(link_id: string, at: string): Promise<boolean>;
  /** Delete the run's copy; yields how many. */
  removeByRun(owner_id: string, run_id: string): Promise<number>;
  /** Delete every copy the owner has; yields how many. Account deletion only. */
  removeAllForOwner(owner_id: string): Promise<number>;
}
