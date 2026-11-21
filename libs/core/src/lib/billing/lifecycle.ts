import {
  currentPeriod,
  DEFAULT_PLAN,
  MANUAL_PROVIDER,
  planTerms,
  TERM_MONTHS,
  type BillingTerm,
  type PlanId,
} from '../plans.js';
import type { PaymentEvent } from '../ports/payments.js';
import type { Purchase } from '../purchase.js';
import type { Subscription } from '../ports/subscription-store.js';

/**
 * The subscription lifecycle — the ONLY code that computes a new subscription
 * record from a payment event.
 *
 *   none      ── activated ──────────────▶ active
 *   active    ── payment_failed ─────────▶ past_due
 *   past_due  ── payment_received ───────▶ active
 *   past_due  ── suspended ──────────────▶ suspended
 *   suspended ── activated | paid ───────▶ active
 *   any live  ── cancelled ──────────────▶ cancelled   (plan kept to period end,
 *                                                       allowance not renewed)
 *   any live  ── ended ──────────────────▶ ended       (terminal)
 *
 * Pure and synchronous, so every edge is a table row in a test, and the
 * idempotent apply step around it only decides WHETHER to run it, never how.
 *
 * Provider notifications arrive late, twice, and out of order. Two rules make
 * that harmless:
 *
 * - An event about a subscription other than the one on record is ignored —
 *   except an activation, which is how an account re-subscribes. A late
 *   cancellation of a replaced subscription must not end the current one.
 * - Dates only move forward. A late activation carrying the period end it saw
 *   at checkout must not undo a renewal already recorded.
 */

export type SubscriptionEvent = Extract<
  PaymentEvent,
  { kind: `subscription_${string}` }
>;

export type TransitionOutcome =
  | { applied: true; next: Subscription }
  | {
      applied: false;
      reason: 'unknown_subscription' | 'not_allowed' | 'no_change';
    };

export interface TransitionContext {
  /** ISO-8601 — stamped on the record as `updated_at`. */
  at: string;
  /** Which provider holds a subscription created by this event. */
  provider: string;
}

export function isSubscriptionEvent(
  event: PaymentEvent,
): event is SubscriptionEvent {
  return event.kind.startsWith('subscription_');
}

/** The term a record is billed on. Records predating terms are monthly. */
export function heldTerm(
  subscription: Pick<Subscription, 'term'>,
): BillingTerm {
  return subscription.term ?? 'monthly';
}

/**
 * The term whose billed amount is exactly `cents`, or null.
 *
 * The amount charged is the objective fact of what was bought, so a renewal
 * decides the term by it rather than by which provider plan the subscription
 * points at — a revision may repoint the plan before the cycle it applies to.
 */
export function termForAmount(plan: PlanId, cents: number): BillingTerm | null {
  const terms = planTerms(plan);
  if (!terms) return null;
  const hit = (Object.keys(terms) as BillingTerm[]).find(
    (term) => terms[term]?.billed_cents === cents,
  );
  return hit ?? null;
}

/**
 * How long an active or past-due record may sit past its period end with no
 * renewal recorded before it stops granting the plan. Longer than the
 * provider's own retry window (three attempts, days apart), so a card being
 * retried keeps its plan; short enough that a renewal or cancellation whose
 * notification was lost — and that reconciliation could not reach — cannot
 * leave an account on a paid plan, renewing monthly, for good.
 */
export const LAPSE_GRACE_DAYS = 16;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The record's period end as a time, or null when absent or unreadable. */
function periodEnd(subscription: Subscription): number | null {
  if (!subscription.current_period_end) return null;
  const end = Date.parse(subscription.current_period_end);
  return Number.isFinite(end) ? end : null;
}

/**
 * The plan an account is entitled to at `now`.
 *
 * `past_due` keeps the plan: the provider is still retrying, and cutting access
 * on the first decline punishes somebody whose card merely expired. A
 * cancellation keeps it until the period it paid for ends — and not after,
 * whether or not the provider's "ended" notification ever arrives. A cancelled
 * record with no readable period end has nothing left to honour and is free.
 *
 * A record still `active` long after its period end, with no renewal recorded
 * (`LAPSE_GRACE_DAYS`), is free too: the provider would have charged by now,
 * so its silence is a missed notification, not a paid plan. A plan granted by
 * hand (`MANUAL_PROVIDER`) is not billed and is exempt.
 */
export function entitledPlan(
  subscription: Subscription | null,
  now: Date = new Date(),
): PlanId {
  if (!subscription) return DEFAULT_PLAN;
  switch (subscription.status) {
    case 'active':
    case 'past_due': {
      const end = periodEnd(subscription);
      const lapsed =
        subscription.provider !== MANUAL_PROVIDER &&
        end !== null &&
        now.getTime() > end + LAPSE_GRACE_DAYS * DAY_MS;
      return lapsed ? DEFAULT_PLAN : subscription.plan;
    }
    case 'cancelled': {
      const end = periodEnd(subscription);
      return end !== null && end > now.getTime()
        ? subscription.plan
        : DEFAULT_PLAN;
    }
    case 'suspended':
    case 'ended':
      return DEFAULT_PLAN;
  }
}

/**
 * How early a renewal may be charged before the period it pays for starts —
 * providers bill a little ahead. A refunded payment made within this of the
 * current period's start still paid for it.
 */
const EARLY_CHARGE_DAYS = 7;

/**
 * The record after a full refund of `refunded`, or null when the refund takes
 * nothing back from the subscription.
 *
 * Money returned buys nothing: when the refunded payment is the one that paid
 * for the CURRENT period, the plan ends now and the account is on Free. Its
 * allowance goes with it; purchased credits are a separate purchase and stay.
 * A refund of an earlier period's payment has nothing left to take back (that
 * period was used), so the plan is untouched — its commission is still
 * reversed by the refund itself.
 *
 * `refunded_at` marks the record so the provider is told to stop billing it.
 */
export function refundSubscription(
  current: Subscription | null,
  refunded: Pick<Purchase, 'item' | 'created_at'>,
  at: string,
): Subscription | null {
  if (!current || refunded.item.kind !== 'subscription') return null;
  if (current.status === 'ended' || current.provider === MANUAL_PROVIDER) {
    return null;
  }
  const end = periodEnd(current);
  if (end !== null) {
    const start = new Date(end);
    start.setUTCMonth(start.getUTCMonth() - TERM_MONTHS[heldTerm(current)]);
    const paidAt = Date.parse(refunded.created_at);
    if (
      Number.isFinite(paidAt) &&
      paidAt < start.getTime() - EARLY_CHARGE_DAYS * DAY_MS
    ) {
      return null;
    }
  }
  return compact({
    ...without(current, 'pending_term', 'payment_retry_at'),
    status: 'ended',
    cancel_at_period_end: false,
    current_period_end: at,
    refunded_at: at,
    updated_at: at,
    revision: (current.revision ?? 0) + 1,
  });
}

/**
 * Whether the plan's monthly allowance still comes back each month: not once
 * the subscription is cancelled. The plan holds to its period end; the
 * allowance does not renew in the meantime.
 */
export function allowanceRenews(subscription: Subscription | null): boolean {
  return subscription?.status !== 'cancelled';
}

/**
 * Whether a cancelled subscription's allowance is over at `now`: it was
 * cancelled in an earlier calendar month than this one. Through the month it
 * was cancelled in, what was left of that month's allowance can still be used;
 * after it, only purchased credits (and, once the plan ends, Free's grant).
 */
export function allowanceEnded(
  subscription: Subscription | null,
  now: Date = new Date(),
): boolean {
  if (!subscription || allowanceRenews(subscription)) return false;
  const at = Date.parse(subscription.cancelled_at ?? subscription.updated_at);
  if (!Number.isFinite(at)) return true;
  return currentPeriod(new Date(at)) !== currentPeriod(now);
}

const laterOf = (a?: string, b?: string): string | undefined => {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(b) > Date.parse(a) ? b : a;
};

/**
 * Firestore refuses `undefined` values, and "absent" is how an optional field
 * is cleared, so every record leaves here without them.
 */
function compact(record: Subscription): Subscription {
  return Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined),
  ) as unknown as Subscription;
}

type Transient = 'pending_term' | 'payment_retry_at';

/** The record without the transient fields named — how an optional one is cleared. */
function without(record: Subscription, ...keys: Transient[]): Subscription {
  const copy = { ...record };
  for (const key of keys) delete copy[key];
  return copy;
}

/** Everything but the bookkeeping, for telling a real change from a replay. */
function sameState(a: Subscription, b: Subscription): boolean {
  const comparable = (record: Subscription) =>
    JSON.stringify(
      Object.entries({ ...record, updated_at: '', revision: 0 }).sort(
        ([x], [y]) => x.localeCompare(y),
      ),
    );
  return comparable(a) === comparable(b);
}

export function transitionSubscription(
  current: Subscription | null,
  event: SubscriptionEvent,
  ctx: TransitionContext,
): TransitionOutcome {
  const next = candidate(current, event, ctx);
  if ('reason' in next) return { applied: false, reason: next.reason };

  const record = compact({
    ...next.record,
    updated_at: ctx.at,
    revision: (current?.revision ?? 0) + 1,
  });
  if (current && sameState(current, record)) {
    return { applied: false, reason: 'no_change' };
  }
  return { applied: true, next: record };
}

type Candidate =
  { record: Subscription } | { reason: 'unknown_subscription' | 'not_allowed' };

function candidate(
  current: Subscription | null,
  event: SubscriptionEvent,
  ctx: TransitionContext,
): Candidate {
  const sameSubscription =
    current?.provider_subscription_id === event.provider_subscription_id;

  if (event.kind === 'subscription_activated') {
    if (!current || !sameSubscription) {
      return {
        record: {
          uid: event.owner_id,
          plan: event.plan,
          term: event.term ?? 'monthly',
          provider: ctx.provider,
          provider_subscription_id: event.provider_subscription_id,
          status: 'active',
          current_period_end: event.current_period_end,
          cancel_at_period_end: false,
          updated_at: ctx.at,
        },
      };
    }
    // Neither a cancelled nor an ended provider subscription comes back, so an
    // activation for one is a notification arriving late.
    if (current.status === 'ended' || current.status === 'cancelled') {
      return { reason: 'not_allowed' };
    }
    return {
      record: {
        ...current,
        // Reactivates a suspension; a late activation must not clear past-due.
        status: current.status === 'suspended' ? 'active' : current.status,
        current_period_end: laterOf(
          current.current_period_end,
          event.current_period_end,
        ),
      },
    };
  }

  if (!current || !sameSubscription) return { reason: 'unknown_subscription' };
  if (current.status === 'ended') return { reason: 'not_allowed' };

  switch (event.kind) {
    case 'subscription_payment_received': {
      const paid =
        termForAmount(current.plan, event.amount_cents) ?? event.term;
      const pending = current.pending_term;
      const promotes = pending !== undefined && pending.term === paid;
      const base = promotes ? without(current, 'pending_term') : current;
      return {
        record: {
          ...without(base, 'payment_retry_at'),
          term: paid ?? current.term,
          // A final payment on a cancelled subscription does not un-cancel it.
          status: current.status === 'cancelled' ? 'cancelled' : 'active',
          current_period_end: laterOf(
            current.current_period_end,
            event.current_period_end,
          ),
        },
      };
    }

    case 'subscription_payment_failed':
      if (current.status !== 'active' && current.status !== 'past_due') {
        return { reason: 'not_allowed' };
      }
      return {
        record: {
          ...current,
          status: 'past_due',
          payment_retry_at: event.retry_at,
        },
      };

    case 'subscription_term_change_scheduled': {
      if (current.status !== 'active' && current.status !== 'past_due') {
        return { reason: 'not_allowed' };
      }
      // Revised back onto the held term: the switch is undone.
      if (event.term === heldTerm(current)) {
        return { record: without(current, 'pending_term') };
      }
      return {
        record: {
          ...current,
          pending_term: {
            term: event.term,
            effective_at: current.current_period_end,
          },
        },
      };
    }

    case 'subscription_cancelled':
      return {
        record: {
          ...without(current, 'pending_term', 'payment_retry_at'),
          status: 'cancelled',
          cancel_at_period_end: true,
          // The first record of it wins: a redelivery must not move it later.
          cancelled_at: current.cancelled_at ?? ctx.at,
          current_period_end: event.effective_at ?? current.current_period_end,
        },
      };

    case 'subscription_suspended':
      return {
        record: {
          ...without(current, 'payment_retry_at'),
          status: 'suspended',
        },
      };

    case 'subscription_ended':
      return {
        record: {
          ...without(current, 'pending_term', 'payment_retry_at'),
          status: 'ended',
          cancel_at_period_end: false,
        },
      };

    case 'subscription_synced': {
      const status = event.status;
      const base =
        status === 'cancelled' || status === 'ended' || status === 'suspended'
          ? without(current, 'pending_term')
          : current;
      return {
        record: {
          ...(status === 'past_due' ? base : without(base, 'payment_retry_at')),
          status,
          cancel_at_period_end: status === 'cancelled',
          ...(status === 'cancelled' && {
            cancelled_at: current.cancelled_at ?? ctx.at,
          }),
          current_period_end: laterOf(
            current.current_period_end,
            event.current_period_end,
          ),
        },
      };
    }
  }
}
