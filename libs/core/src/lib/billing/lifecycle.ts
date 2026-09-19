import {
  DEFAULT_PLAN,
  planTerms,
  type BillingTerm,
  type PlanId,
} from '../plans.js';
import type { PaymentEvent } from '../ports/payments.js';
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
 *   any live  ── cancelled ──────────────▶ cancelled   (plan kept to period end)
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
 * The plan an account is entitled to at `now`.
 *
 * `past_due` keeps the plan: the provider is still retrying, and cutting access
 * on the first decline punishes somebody whose card merely expired. A
 * cancellation keeps it until the period it paid for ends — and not after,
 * whether or not the provider's "ended" notification ever arrives.
 */
export function entitledPlan(
  subscription: Subscription | null,
  now: Date = new Date(),
): PlanId {
  if (!subscription) return DEFAULT_PLAN;
  switch (subscription.status) {
    case 'active':
    case 'past_due':
      return subscription.plan;
    case 'cancelled':
      return periodOpen(subscription, now) ? subscription.plan : DEFAULT_PLAN;
    case 'suspended':
    case 'ended':
      return DEFAULT_PLAN;
  }
}

function periodOpen(subscription: Subscription, now: Date): boolean {
  if (!subscription.current_period_end) return true;
  const end = Date.parse(subscription.current_period_end);
  return !Number.isFinite(end) || end > now.getTime();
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
          current_period_end: laterOf(
            current.current_period_end,
            event.current_period_end,
          ),
        },
      };
    }
  }
}
