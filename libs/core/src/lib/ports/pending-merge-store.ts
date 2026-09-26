import type { PendingMerge } from '../pending-merge.js';

/**
 * Persistence for merge proposals (`profile-ingestion`, #41).
 *
 * Owner-scoped by construction, like `RunStore`: `get` and `remove` require the
 * owner and yield nothing for a mismatch, so another account's proposal answers
 * exactly as one that does not exist.
 *
 * Records **expire**. Implementations are responsible for not returning an
 * expired proposal, and the deployment is responsible for actually deleting it —
 * a TTL that only hides a record still holds two resumes.
 */
export interface PendingMergeStore {
  create(merge: PendingMerge): Promise<PendingMerge>;
  /** Null when it does not exist, belongs to another owner, or has expired. */
  get(id: string, owner_id: string): Promise<PendingMerge | null>;
  remove(id: string, owner_id: string): Promise<void>;
  /** Delete every proposal the owner has, expired or not; yields how many. */
  removeAllForOwner(owner_id: string): Promise<number>;
}
