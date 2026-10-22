import {
  PendingMergeSchema,
  type PendingMerge,
  type PendingMergeStore,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'pending_merges';

/**
 * `PendingMergeStore` backed by Firestore (`pending_merges/{id}`).
 *
 * Owner-scoped on read, like `RunStore`: a mismatch yields nothing, so another
 * account's proposal answers exactly as one that does not exist.
 *
 * **Expiry is enforced on read as well as by the TTL policy.** A TTL is a
 * background process with no latency guarantee, so a record past `expires_at` is
 * refused here rather than trusted to be gone — and the deployment's TTL policy
 * on `expires_ttl` is what actually deletes it, because a proposal that is merely
 * hidden still holds two resumes.
 *
 * Read through the schema, like the career record it holds two resumes of: a
 * proposal written before a resume field existed has none of it.
 */
export function createFirestorePendingMergeStore(
  now: () => Date = () => new Date(),
): PendingMergeStore {
  const collection = () => getDb().collection(COLLECTION);

  return {
    async create(merge: PendingMerge): Promise<PendingMerge> {
      await collection()
        .doc(merge.id)
        .set({
          ...merge,
          // Firestore TTL deletes only on a Timestamp; `expires_at` is a string.
          expires_ttl: new Date(merge.expires_at),
        });
      return merge;
    },

    async get(id, owner_id): Promise<PendingMerge | null> {
      const snap = await collection().doc(id).get();
      if (!snap.exists) return null;
      const data = snap.data() as PendingMerge;
      if (data.owner_id !== owner_id) return null;
      if (Date.parse(data.expires_at) <= now().getTime()) return null;
      return PendingMergeSchema.parse(data);
    },

    async remove(id, owner_id): Promise<void> {
      const snap = await collection().doc(id).get();
      if (!snap.exists) return;
      if ((snap.data() as PendingMerge).owner_id !== owner_id) return;
      await collection().doc(id).delete();
    },

    async removeAllForOwner(owner_id) {
      return deleteMatching(collection().where('owner_id', '==', owner_id));
    },
  };
}
