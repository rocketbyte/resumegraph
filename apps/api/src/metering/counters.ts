import { currentPeriod, DEFAULT_PLAN, type Usage } from '@cvgs/core';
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
  /** Delete the counter; yields whether there was one. Account deletion only. */
  remove(uid: string): Promise<boolean>;
}

const COLLECTION = 'usage';

/**
 * Normalize a stored/absent usage to the current period.
 *
 * The month roll resets `count` and **carries `credit_balance` across** — this is
 * the line that implements "purchased credits never expire". A record written
 * before credits existed has no field, which reads as zero.
 *
 * `plan` is carried too, but only as a cache: the meter overwrites it from the
 * subscription record on every reserve, because a plan that survives a period
 * roll only by being copied forward is a plan that eventually will not.
 */
function normalize(
  uid: string,
  existing: Usage | undefined,
  period: string,
): Usage {
  const credit_balance = existing?.credit_balance ?? 0;
  if (existing && existing.period === period)
    return { ...existing, credit_balance };
  return {
    uid,
    plan: existing?.plan ?? DEFAULT_PLAN,
    period,
    count: 0,
    // Per-period, like `count`: the career-record allowance resets on the roll.
    source_additions: 0,
    translations: 0,
    credit_balance,
  };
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
    async remove(uid) {
      const existed = (await ref(uid).get()).exists;
      await ref(uid).delete();
      return existed;
    },
  };
}
