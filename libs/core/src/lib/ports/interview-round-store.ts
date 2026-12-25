import type { CalendarSyncJob } from '../google-calendar.js';
import type { InterviewRound } from '../interview-round.js';

/**
 * Persistence for interview rounds (`interview-schedule`, #126). Owner-scoped:
 * every method takes the owner and yields nothing for another's round.
 *
 * A write that must also reach the owner's Google calendar carries a job, which
 * is stored in the SAME transaction as the round (#177): a change is either
 * saved with the promise to send it, or not saved.
 *
 * @pii prep notes and reflections are content.
 */
export interface InterviewRoundStore {
  create(round: InterviewRound, job?: CalendarSyncJob): Promise<void>;
  /** Null when the round does not exist OR is owned by another user. */
  get(owner_id: string, id: string): Promise<InterviewRound | null>;
  /** Soonest first. */
  listForApplication(
    owner_id: string,
    application_id: string,
  ): Promise<InterviewRound[]>;
  /** Rounds starting in `[from, to)`, soonest first. */
  listInWindow(
    owner_id: string,
    from: string,
    to: string,
  ): Promise<InterviewRound[]>;
  /** The rounds holding any of these Google events, live or not (#177). */
  listByGoogleEvents(
    owner_id: string,
    event_ids: string[],
  ): Promise<InterviewRound[]>;
  /** Every round the owner has, for the data export. */
  listAllForOwner(owner_id: string): Promise<InterviewRound[]>;
  /**
   * Read the round and apply `fn`'s decision in one transaction. Null when the
   * round is missing or foreign; `fn` may throw to abort.
   */
  update(
    owner_id: string,
    id: string,
    fn: (current: InterviewRound) => InterviewRound | 'unchanged',
    jobOf?: (
      before: InterviewRound,
      after: InterviewRound,
    ) => CalendarSyncJob | undefined,
  ): Promise<InterviewRound | null>;
  remove(
    owner_id: string,
    id: string,
    jobOf?: (round: InterviewRound) => CalendarSyncJob | undefined,
  ): Promise<boolean>;
  removeForApplication(
    owner_id: string,
    application_id: string,
    jobOf?: (round: InterviewRound) => CalendarSyncJob | undefined,
  ): Promise<number>;
  removeAllForOwner(owner_id: string): Promise<number>;
}
