import { currentPeriod, type Usage } from '@cvgs/core';
import { getDb } from '../firebase.js';

/**
 * Transactional access to a user's usage counter. `withUsage` reads the current
 * (period-normalized) usage, hands it to `mutate`, atomically writes the returned
 * `next`, and yields `value`. Atomicity is the whole point: read-check-increment
 * must not race. `read` is a non-mutating, period-normalized view.
 */
export interface UsageCounters {
  withUsage<T>(
    uid: string,
    mutate: (current: Usage) => { next: Usage; value: T },
  ): Promise<T>;
  read(uid: string): Promise<Usage>;
}

const COLLECTION = 'usage';

/** Normalize a stored/absent usage to the current period (reset count on roll). */
function normalize(uid: string, existing: Usage | undefined, period: string): Usage {
  if (existing && existing.period === period) return existing;
  return { uid, plan: existing?.plan ?? 'free', period, count: 0 };
}

/** `UsageCounters` backed by Firestore `runTransaction` over `usage/{uid}`. */
export function createFirestoreUsageCounters(
  now: () => Date = () => new Date(),
): UsageCounters {
  const ref = (uid: string) => getDb().collection(COLLECTION).doc(uid);
  return {
    async withUsage(uid, mutate) {
      return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref(uid));
        const current = normalize(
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
      return normalize(
        uid,
        snap.exists ? (snap.data() as Usage) : undefined,
        currentPeriod(now()),
      );
    },
  };
}
