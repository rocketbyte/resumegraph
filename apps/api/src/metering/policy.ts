import { randomUUID } from 'node:crypto';
import {
  DEFAULT_PLAN,
  planAllowance,
  planLimit,
  planSourceAdditions,
  type MeteredOperation,
  type PlanId,
  type Reservation,
  type Subscription,
  type SubscriptionStore,
  type SubscriptionView,
  type UsageMeter,
  type UsageView,
} from '@cvgs/core';
import type { UsageCounters } from './counters.js';

/**
 * The metering policy — reserve/release — written once over the `UsageCounters`
 * transaction abstraction, so the exact enforcement path is the same for
 * Firestore (prod) and the in-memory store (tests).
 *
 * - `reserve`: atomically take from the month's plan allowance, else from the
 *   purchased credit balance, else refuse.
 * - `release`: atomically refund to whichever bucket the reservation drew from.
 *
 * There is no `commit`. It existed only to report a metered run to Stripe; the
 * product sells allowances and credits in advance, so a finished run generates
 * nothing to report. A reservation is spent unless it is released.
 */

/**
 * The plan an account is entitled to, from its subscription record.
 *
 * A cancelled subscription keeps its plan until the period actually ends —
 * somebody who cancels on day 2 paid for day 30. Only `ended` (and a missing
 * record) falls back to free.
 */
export function entitledPlan(subscription: Subscription | null): PlanId {
  if (!subscription) return DEFAULT_PLAN;
  return subscription.status === 'ended' ? DEFAULT_PLAN : subscription.plan;
}

export function createMeter(
  counters: UsageCounters,
  subscriptions: SubscriptionStore,
): UsageMeter {
  return {
    async reserve(
      uid: string,
      operation: MeteredOperation = 'run',
    ): Promise<Reservation | null> {
      /*
       * The subscription is read BEFORE the transaction rather than inside it.
       * A plan change landing in the same instant would at worst apply from the
       * next run, and threading a second document read through the counter
       * abstraction would buy nothing against that — the provider's webhook is
       * already seconds behind the user's click.
       */
      const plan = entitledPlan(await subscriptions.get(uid));

      return counters.withUsage<Reservation | null>(uid, (current) => {
        // Stamp the entitled plan onto the counter, so the stored record and the
        // enforced limit cannot disagree.
        const usage = { ...current, plan };

        const used =
          operation === 'run' ? usage.count : (usage.source_additions ?? 0);
        if (used < planAllowance(plan, operation)) {
          return {
            next:
              operation === 'run'
                ? { ...usage, count: used + 1 }
                : { ...usage, source_additions: used + 1 },
            value: {
              id: randomUUID(),
              owner_id: uid,
              operation,
              source: 'allowance',
            },
          };
        }
        /*
         * Allowance spent — fall back to purchased credits, but only for a
         * tailoring run. A credit is sold as "one tailored resume"; spending one
         * on an upload would make that description false, in the same way
         * charging the run allowance for an upload would.
         */
        if (operation === 'run' && usage.credit_balance > 0) {
          return {
            next: { ...usage, credit_balance: usage.credit_balance - 1 },
            value: {
              id: randomUUID(),
              owner_id: uid,
              operation,
              source: 'credit',
            },
          };
        }
        return { next: usage, value: null };
      });
    },

    async release(reservation: Reservation): Promise<void> {
      await counters.withUsage(reservation.owner_id, (current) => ({
        next:
          reservation.source === 'credit'
            ? { ...current, credit_balance: current.credit_balance + 1 }
            : reservation.operation === 'source_addition'
              ? {
                  ...current,
                  source_additions: Math.max(
                    0,
                    (current.source_additions ?? 0) - 1,
                  ),
                }
              : { ...current, count: Math.max(0, current.count - 1) },
        value: undefined,
      }));
    },
  };
}

/** The owner-facing subscription summary. Drops the provider reference. */
function toView(subscription: Subscription | null): SubscriptionView | null {
  if (!subscription) return null;
  return {
    status: subscription.status,
    /* How it is billed, not what is enforced — the meter never reads this. */
    term: subscription.term,
    current_period_end: subscription.current_period_end,
    cancel_at_period_end: subscription.cancel_at_period_end,
  };
}

function isStale(subscription: Subscription | null, now: Date): boolean {
  if (!subscription?.current_period_end) return false;
  if (subscription.status === 'ended') return false;
  const end = Date.parse(subscription.current_period_end);
  return Number.isFinite(end) && end < now.getTime();
}

/**
 * Owner-facing plan + remaining quota + credits + subscription.
 *
 * `reconcile` is optional and is how a missed provider notification stops being
 * permanent: when the stored subscription is past its period end, the provider is
 * consulted before answering. Left unwired (dev, tests, no payment config) the
 * view reports what is stored — the same code path minus the refresh, rather than
 * a second untested one.
 */
export function makeUsageView(
  counters: UsageCounters,
  subscriptions: SubscriptionStore,
  reconcile?: (subscription: Subscription) => Promise<Subscription | null>,
  now: () => Date = () => new Date(),
) {
  return async (uid: string): Promise<UsageView> => {
    const usage = await counters.read(uid);
    let subscription = await subscriptions.get(uid);

    if (reconcile && subscription && isStale(subscription, now())) {
      // Best-effort: a provider outage must not take down the account screen.
      subscription = await reconcile(subscription).catch(() => subscription);
    }

    const plan = entitledPlan(subscription);
    const limit = planLimit(plan);
    const sourceLimit = planSourceAdditions(plan);
    const sourcesUsed = usage.source_additions ?? 0;
    return {
      plan,
      limit,
      used: usage.count,
      remaining: Math.max(0, limit - usage.count),
      source_additions_limit: sourceLimit,
      source_additions_used: sourcesUsed,
      source_additions_remaining: Math.max(0, sourceLimit - sourcesUsed),
      period: usage.period,
      credits: usage.credit_balance,
      subscription: toView(subscription),
    };
  };
}
