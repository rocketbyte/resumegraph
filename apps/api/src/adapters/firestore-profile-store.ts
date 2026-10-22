import type { ProfileStore, UserProfile } from '@resumegraph/core';
import { getDb } from '../firebase.js';

const COLLECTION = 'users';

/**
 * `ProfileStore` backed by Firestore (`users/{uid}`). Writes the whole document:
 * callers hand over a complete profile, and a merging write could never clear a
 * field the user removed.
 */
export function createFirestoreProfileStore(): ProfileStore {
  const collection = () => getDb().collection(COLLECTION);
  return {
    async get(uid): Promise<UserProfile | null> {
      const snap = await collection().doc(uid).get();
      return snap.exists ? (snap.data() as UserProfile) : null;
    },
    async upsert(profile): Promise<UserProfile> {
      await collection().doc(profile.uid).set(profile);
      return profile;
    },
    async remove(uid): Promise<boolean> {
      const ref = collection().doc(uid);
      const existed = (await ref.get()).exists;
      await ref.delete();
      return existed;
    },
  };
}
