import type { ProfileStore, UserProfile } from '@cvgs/core';
import { getDb } from '../firebase.js';

const COLLECTION = 'users';

/** `ProfileStore` backed by Firestore (`users/{uid}`), merge-upsert. */
export function createFirestoreProfileStore(): ProfileStore {
  const collection = () => getDb().collection(COLLECTION);
  return {
    async get(uid): Promise<UserProfile | null> {
      const snap = await collection().doc(uid).get();
      return snap.exists ? (snap.data() as UserProfile) : null;
    },
    async upsert(profile): Promise<UserProfile> {
      await collection().doc(profile.uid).set(profile, { merge: true });
      const snap = await collection().doc(profile.uid).get();
      return snap.data() as UserProfile;
    },
  };
}
