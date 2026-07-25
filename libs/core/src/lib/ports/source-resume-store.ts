import type { SourceResume } from '../source-resume.js';

/** Input to record a provided resume (the store assigns id + created_at). */
export interface RecordSourceResumeInput {
  owner_id: string;
  /** Key of the already-stored original in the `ResumeFileStore`. */
  resume_ref: string;
  /** @pii — display label, as the upload supplied it. */
  filename?: string;
  content_type: string;
}

/**
 * A source entry plus the storage key it points at. Server-side only: the key
 * never crosses the API boundary (see `SourceResumeSchema`).
 */
export interface StoredSourceResume extends SourceResume {
  resume_ref: string;
}

/**
 * The candidate's own previously provided resumes, so a new tailoring can start
 * from one instead of a re-upload. Owner-scoped: reads require the `owner_id`
 * and yield nothing for a mismatch, so a wrong-owner id is indistinguishable
 * from a missing one.
 *
 * Holds **metadata only** — the resume bytes stay the single copy in the
 * `ResumeFileStore`, and the extracted text is not persisted here at all.
 * Introduced by `resume-source-library` (#20); retention/deletion of the
 * collection, together with the blobs its rows reference, is owned by #21.
 *
 * @pii filenames commonly contain the candidate's name.
 */
export interface SourceResumeStore {
  record(input: RecordSourceResumeInput): Promise<SourceResume>;
  /** Owner-scoped, newest first, at most `limit` entries. */
  listByOwner(owner_id: string, limit: number): Promise<SourceResume[]>;
  /** Returns null when the entry does not exist OR is owned by another user. */
  getById(owner_id: string, id: string): Promise<StoredSourceResume | null>;
}
