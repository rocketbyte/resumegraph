import type { InterviewRound } from '../interview-round.js';

/**
 * Persistence for interview rounds (`interview-schedule`, #126). Owner-scoped:
 * every method takes the owner and yields nothing for another's round.
 *
 * @pii prep notes and reflections are content.
 */
export interface InterviewRoundStore {
  create(round: InterviewRound): Promise<void>;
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
  ): Promise<InterviewRound | null>;
  remove(owner_id: string, id: string): Promise<boolean>;
  removeForApplication(
    owner_id: string,
    application_id: string,
  ): Promise<number>;
  removeAllForOwner(owner_id: string): Promise<number>;
}
