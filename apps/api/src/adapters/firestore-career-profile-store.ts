import type {
  CareerProfile,
  CareerProfileStore,
  CareerProfileWrite,
} from '@cvgs/core';
import { getDb } from '../firebase.js';

const COLLECTION = 'career_profiles';

/**
 * `CareerProfileStore` backed by Firestore (`career_profiles/{uid}`).
 *
 * The document id **is** the owner, so there is no owner mismatch to defend
 * against on read — a caller can only ask for their own. That is also why there
 * is no query and no index: one record per account, addressed directly.
 *
 * Writes go through a **transaction** that re-reads the version. A
 * read-then-write without one is precisely the lost update the version field
 * exists to prevent, and it would be invisible in testing because it needs two
 * concurrent writers to show up.
 *
 * `set` without `{ merge: true }`: the record is replaced wholesale. Merge
 * deep-merges maps and would resurrect a provenance entry or an evidence item
 * the owner deleted — see the note on `ProvenanceSchema`.
 */
export function createFirestoreCareerProfileStore(): CareerProfileStore {
  const collection = () => getDb().collection(COLLECTION);

  return {
    async get(owner_id): Promise<CareerProfile | null> {
      const snap = await collection().doc(owner_id).get();
      return snap.exists ? (snap.data() as CareerProfile) : null;
    },

    async put(profile, base_version): Promise<CareerProfileWrite> {
      const db = getDb();
      const ref = collection().doc(profile.owner_id);
      return db.runTransaction(async (tx): Promise<CareerProfileWrite> => {
        const snap = await tx.get(ref);
        const current = snap.exists
          ? (snap.data() as CareerProfile)
          : undefined;
        const expected = current?.version ?? 0;
        if (expected !== base_version) {
          return {
            ok: false,
            reason: 'conflict',
            current: current as CareerProfile,
          };
        }
        const now = new Date().toISOString();
        const next: CareerProfile = {
          ...profile,
          version: expected + 1,
          created_at: current?.created_at ?? now,
          updated_at: now,
        };
        tx.set(ref, next);
        return { ok: true, profile: next };
      });
    },

    async remove(owner_id): Promise<void> {
      await collection().doc(owner_id).delete();
    },
  };
}
