import {
  GUEST_LIMITS,
  type GuestSession,
  type GuestSessionStore,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';

const COLLECTION = 'guest_sessions';
const DAY = 24 * 60 * 60 * 1000;

/** Firestore's "a document with this id already exists". */
function alreadyExists(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === 6 || code === 'already-exists';
}

/**
 * `guest_sessions/{uid}` (#117): when a guest started and when their work
 * expires. Ids and timestamps only.
 *
 * Deliberately NO TTL policy. The guest sweep deletes this record after it has
 * erased the guest — a platform TTL that removed it first would leave the
 * guest's documents with nothing pointing at them, kept forever.
 */
export function createFirestoreGuestSessionStore(): GuestSessionStore {
  const collection = () => getDb().collection(COLLECTION);
  return {
    async touch(uid, now) {
      try {
        await collection()
          .doc(uid)
          .create({
            uid,
            created_at: now.toISOString(),
            expires_at: new Date(
              now.getTime() + GUEST_LIMITS.session_days * DAY,
            ).toISOString(),
          });
      } catch (error) {
        // The session started earlier; its expiry is not extended by use.
        if (!alreadyExists(error)) throw error;
      }
    },
    async expired(now, limit) {
      const snap = await collection()
        .where('expires_at', '<=', now.toISOString())
        .orderBy('expires_at')
        .limit(limit)
        .get();
      return snap.docs.map((d) => d.data() as GuestSession);
    },
    async remove(uid) {
      const ref = collection().doc(uid);
      const snap = await ref.get();
      if (!snap.exists) return false;
      await ref.delete();
      return true;
    },
  };
}
