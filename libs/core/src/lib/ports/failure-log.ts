import type { FailureProcess, FailureRecord, NewFailure } from '../failure.js';

/**
 * The audit of failed processes. Owner-scoped on every read, and blind to
 * expired records: TTL deletion can lag, and an expired failure is not one to
 * act on.
 */
export interface FailureLog {
  /** Record a failure; `attempt` counts the open ones for the same subject. */
  record(failure: NewFailure): Promise<FailureRecord>;
  /** The newest open, unexpired failure of any of `processes` on `subjectId`. */
  latestOpen(
    ownerId: string,
    subjectId: string,
    processes: readonly FailureProcess[],
  ): Promise<FailureRecord | null>;
  /** Mark every open failure of `process` on `subjectId` resolved. */
  resolve(
    ownerId: string,
    subjectId: string,
    process: FailureProcess,
  ): Promise<void>;
  /** Delete every record about the owner; yields how many. Account deletion only. */
  removeAllForOwner(ownerId: string): Promise<number>;
}
