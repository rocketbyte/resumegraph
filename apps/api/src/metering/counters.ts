import { currentPeriod, rollUsage, type Usage } from '@resumegraph/core';
import { getDb } from '../firebase.js';

/**
 * Transactional access to a user's usage counter. `withUsage` reads the current
 * (period-normalized, `rollUsage`) usage, hands it to `mutate`, atomically writes the returned
 * `next`, and yields `value`. Atomicity is the whole point: read-check-increment
 * must not race. `read` is a non-mutating, period-normalized view.
 */
export interface UsageCounters {
  withUsage<T>(
    uid: string,
    mutate: (current: Usage) => { next: Usage; value: T },
  ): Promise<T>;
  read(uid: string): Promise<Usage>;
  /** Delete the counter; yields whether there was one. Account deletion only. */
  remove(uid: string): Promise<boolean>;
}

const COLLECTION = 'usage';

/** `UsageCounters` backed by Firestore `runTransaction` over `usage/{uid}`. */
export function createFirestoreUsageCounters(
  now: () => Date = () => new Date(),
): UsageCounters {
  const ref = (uid: string) => getDb().collection(COLLECTION).doc(uid);
  return {
    async withUsage(uid, mutate) {
      return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref(uid));
        const current = rollUsage(
          uid,
          snap.exists ? (snap.data() as Usage) : undefined,
          currentPeriod(now()),
        );
        const { next, value } = mutate(current);
        tx.set(ref(uid), next);
        return value;
      });
    },
    async read(uid) {
      const snap = await ref(uid).get();
      return rollUsage(
        uid,
        snap.exists ? (snap.data() as Usage) : undefined,
        currentPeriod(now()),
      );
    },
    async remove(uid) {
      const existed = (await ref(uid).get()).exists;
      await ref(uid).delete();
      return existed;
    },
  };
}
