import type { RateLimitDecision, RateLimiter } from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';
import { windowOf } from '../metering/rate-limit.js';

const COLLECTION = 'rate_limits';

/**
 * `RateLimiter` backed by Firestore (`rate_limits/{key}:{windowStart}`).
 *
 * One document per key per window, incremented in a transaction, so concurrent
 * requests on different instances cannot both take the last slot. The document
 * carries `expires_at` for the deployment's TTL policy; nothing ever reads an
 * old window, so a late deletion costs storage only.
 *
 * Holds a count and a window start, keyed by uid and route class — no request
 * content.
 */
export function createFirestoreRateLimiter(
  now: () => Date = () => new Date(),
): RateLimiter {
  return {
    async hit(key, limit, windowSeconds): Promise<RateLimitDecision> {
      const { start, resetsInSeconds } = windowOf(
        now().getTime(),
        windowSeconds,
      );
      const db = getDb();
      const ref = db.collection(COLLECTION).doc(`${key}:${start}`);
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const count = snap.exists ? (snap.get('count') as number) : 0;
        if (count >= limit) {
          return { allowed: false, retryAfterSeconds: resetsInSeconds };
        }
        tx.set(ref, {
          key,
          count: count + 1,
          window_start: new Date(start).toISOString(),
          expires_at: new Date(start + windowSeconds * 2000),
        });
        return { allowed: true };
      });
    },

    async forget(keyPrefix) {
      return deleteMatching(
        getDb()
          .collection(COLLECTION)
          .where('key', '>=', keyPrefix)
          .where('key', '<', `${keyPrefix}\uf8ff`),
      );
    },
  };
}
