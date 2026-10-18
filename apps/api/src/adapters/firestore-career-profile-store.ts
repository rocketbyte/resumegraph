import {
  CareerProfileSchema,
  type CareerProfile,
  type CareerProfileStore,
  type CareerProfileWrite,
} from '@resumegraph/core';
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
 *
 * **Read through the schema, never cast.** A record is written once and read
 * for as long as the account lives, so a field the resume schema gained since —
 * languages, courses, section headings — is absent from every older record, and
 * only parsing applies its default. A cast handed `carryFromRecord` a record
 * with no `achievements`, and every resume written from it failed.
 */
export function createFirestoreCareerProfileStore(): CareerProfileStore {
  const collection = () => getDb().collection(COLLECTION);

  return {
    async get(owner_id): Promise<CareerProfile | null> {
      const snap = await collection().doc(owner_id).get();
      return snap.exists ? CareerProfileSchema.parse(snap.data()) : null;
    },

    async put(profile, base_version): Promise<CareerProfileWrite> {
      const db = getDb();
      const ref = collection().doc(profile.owner_id);
      return db.runTransaction(async (tx): Promise<CareerProfileWrite> => {
        const snap = await tx.get(ref);
        const current = snap.exists
          ? CareerProfileSchema.parse(snap.data())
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
