import type { LanguageCode, ResumeVersion } from '../translation.js';

/**
 * Every language a resume has been in (`resume-translation`, #100), kept so
 * switching back costs nothing. Owner-scoped like `RunStore`: reads require the
 * owner and yield nothing for a mismatch.
 *
 * @pii a version holds the whole resume in one language.
 */
export interface ResumeVersionStore {
  get(
    runId: string,
    ownerId: string,
    language: LanguageCode,
  ): Promise<ResumeVersion | null>;
  /** Every version of one run, without their resumes — the menu needs states only. */
  list(
    runId: string,
    ownerId: string,
  ): Promise<Pick<ResumeVersion, 'language' | 'lineage' | 'content_hash'>[]>;
  /** Every version of one run, in full — for the personal-data export. */
  listFull(runId: string, ownerId: string): Promise<ResumeVersion[]>;
  put(version: ResumeVersion): Promise<void>;
  /** Delete every version of one run; yields how many. */
  removeByRun(runId: string, ownerId: string): Promise<number>;
  /** Delete every version the owner has; yields how many. Account deletion only. */
  removeAllForOwner(ownerId: string): Promise<number>;
}
