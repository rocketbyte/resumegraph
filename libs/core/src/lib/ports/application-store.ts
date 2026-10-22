import type { ActivityRecord, ApplicationRecord } from '../application.js';

/** A page of a listing, newest first; `next_cursor` is absent on the last page. */
export interface Page<T> {
  items: T[];
  next_cursor?: string;
}

/**
 * What a mutation writes, decided by the caller from the record it was given
 * inside the store's transaction: the next record, the activity entries to put
 * (new or replaced) and the entry ids to remove — or `'unchanged'` to write
 * nothing at all.
 */
export type ApplicationMutation =
  | 'unchanged'
  | {
      next: ApplicationRecord;
      put?: ActivityRecord[];
      remove?: string[];
    };

/**
 * Persistence for applications and their activity logs (`job-applications`,
 * #122). Owner-scoped: every method takes the owner and yields nothing for a
 * record owned by someone else.
 *
 * The rules live in `libs/core` (`applyStageChange`, `applyApplicationPatch`);
 * the store only makes each mutation atomic — the record and its activity
 * entries are written together or not at all.
 *
 * @pii notes and the pasted posting are content; salary figures are financial.
 */
export interface ApplicationStore {
  create(record: ApplicationRecord, activity: ActivityRecord[]): Promise<void>;
  /** Null when the application does not exist OR is owned by another user. */
  get(owner_id: string, id: string): Promise<ApplicationRecord | null>;
  /** Newest activity first. */
  list(
    owner_id: string,
    query: { archived: boolean; limit: number; cursor?: string },
  ): Promise<Page<ApplicationRecord>>;
  /**
   * Read the record and apply `fn`'s decision in one transaction. Null when the
   * application is missing or foreign; `fn` may throw to abort with nothing
   * written.
   */
  mutate(
    owner_id: string,
    id: string,
    fn: (current: ApplicationRecord) => ApplicationMutation,
  ): Promise<ApplicationRecord | null>;
  /** Non-archived applications — the account cap's count. */
  countActive(owner_id: string): Promise<number>;
  getActivity(
    owner_id: string,
    application_id: string,
    entry_id: string,
  ): Promise<ActivityRecord | null>;
  /** Newest first. */
  listActivity(
    owner_id: string,
    application_id: string,
    page: { limit: number; cursor?: string },
  ): Promise<Page<ActivityRecord>>;
  /** The record and every activity entry under it; false when missing or foreign. */
  remove(owner_id: string, id: string): Promise<boolean>;
  removeAllForOwner(owner_id: string): Promise<number>;
  removeAllActivityForOwner(owner_id: string): Promise<number>;
}
