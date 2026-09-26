import {
  currentPeriod,
  DEFAULT_PLAN,
  type Purchase,
  type Subscription,
  type Usage,
} from '@cvgs/core';
import { getDb } from '../firebase.js';

/**
 * Transactional application of a payment event.
 *
 * The idempotency guard and the effect it guards MUST be one atomic write, and
 * that is the only reason this abstraction exists rather than separate store
 * methods. Split them and either order loses money:
 *
 * - guard first, then effect: a crash in between means the retry is skipped and
 *   the buyer paid for nothing;
 * - effect first, then guard: a crash in between means the retry applies twice
 *   and the buyer is credited twice.
 *
 * The provider retries a non-2xx up to 25 times over 3 days, so "unlikely" is not
 * a safe assumption. `applyOnce` reads the guard, the subscription, the usage
 * counter and (when asked) the purchase a refund refers to, hands them to
 * `mutate`, and writes everything the mutation returned in one transaction.
 *
 * Same shape as `UsageCounters` for the same reason: the enforcement path is
 * written once and runs identically against Firestore and the in-memory double.
 */
export interface PaymentStateSnapshot {
  subscription: Subscription | null;
  usage: Usage;
  /** The purchase named by `options.purchaseByReference`, when one was asked for. */
  purchase: Purchase | null;
}

export interface PaymentStateChange {
  subscription?: Subscription;
  usage?: Usage;
  /** A new purchase to record. */
  purchase?: Purchase;
  /** Rewrite of the purchase that was read — used to mark a refund. */
  updated_purchase?: Purchase;
}

export interface ApplyOptions {
  /**
   * Provider reference of an existing purchase to load into the snapshot. Known
   * from the event before `mutate` runs, which is what lets the read happen
   * before any write — Firestore requires that ordering.
   */
  purchaseByReference?: string;
}

export interface PaymentState {
  /**
   * Applies `mutate` exactly once for `event_id`. Returns false when the event
   * was already applied — which is a success for the caller, not an error.
   */
  applyOnce(
    event_id: string,
    uid: string,
    mutate: (current: PaymentStateSnapshot) => PaymentStateChange,
    options?: ApplyOptions,
  ): Promise<boolean>;
}

const EVENTS = 'payment_events';
const SUBSCRIPTIONS = 'subscriptions';
const USAGE = 'usage';
const PURCHASES = 'purchases';

/** Period-normalized usage, carrying credits across the month roll. */
export function normalizeUsage(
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
    source_additions: 0,
    translations: 0,
    credit_balance,
  };
}

export function createFirestorePaymentState(
  now: () => Date = () => new Date(),
): PaymentState {
  return {
    async applyOnce(event_id, uid, mutate, options) {
      const db = getDb();
      return db.runTransaction(async (tx) => {
        const eventRef = db.collection(EVENTS).doc(event_id);
        const subRef = db.collection(SUBSCRIPTIONS).doc(uid);
        const usageRef = db.collection(USAGE).doc(uid);

        // Every read before every write — Firestore's rule, not a preference.
        const eventSnap = await tx.get(eventRef);
        if (eventSnap.exists) return false;

        const [subSnap, usageSnap] = await Promise.all([
          tx.get(subRef),
          tx.get(usageRef),
        ]);

        let purchase: Purchase | null = null;
        if (options?.purchaseByReference) {
          const found = await tx.get(
            db
              .collection(PURCHASES)
              .where('provider_reference', '==', options.purchaseByReference)
              .limit(1),
          );
          purchase = found.empty ? null : (found.docs[0].data() as Purchase);
        }

        const change = mutate({
          subscription: subSnap.exists
            ? (subSnap.data() as Subscription)
            : null,
          usage: normalizeUsage(
            uid,
            usageSnap.exists ? (usageSnap.data() as Usage) : undefined,
            currentPeriod(now()),
          ),
          purchase,
        });

        tx.set(eventRef, {
          event_id,
          owner_id: uid,
          applied_at: now().toISOString(),
        });
        if (change.subscription) tx.set(subRef, change.subscription);
        if (change.usage) tx.set(usageRef, change.usage);
        for (const record of [change.purchase, change.updated_purchase]) {
          if (record) tx.set(db.collection(PURCHASES).doc(record.id), record);
        }
        return true;
      });
    },
  };
}
