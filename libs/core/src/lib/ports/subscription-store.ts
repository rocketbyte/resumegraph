import type {
  BillingTerm,
  PendingTerm,
  PlanId,
  SubscriptionStatus,
} from '../plans.js';

/**
 * An account's subscription. The **source of truth for the plan the meter
 * enforces** — deliberately not the per-period usage counter, which is rebuilt on
 * every month roll: a plan that survives only by being copied forward is a plan
 * that will eventually not be.
 *
 * `cancel_at_period_end` and `status` are separate on purpose. A cancelled
 * subscription keeps its plan in force until `current_period_end`, because
 * somebody who cancels on day 2 paid for day 30 — but its monthly allowance
 * stops renewing: what is left this month, and any purchased credits, are
 * what remain. Only `ended` (or the period's end) drops the account.
 *
 * Not PII: an account id, a provider reference, a plan, and dates. No payer name,
 * no contact detail, no payment instrument — the provider holds those and this
 * system never receives them.
 */
export interface Subscription {
  uid: string;
  plan: PlanId;
  /**
   * How the plan is paid for. Records written before terms existed carry none,
   * and read as monthly — which is what they are, so no migration is owed.
   *
   * The meter never reads this: the term is how you pay, the plan is what is
   * enforced. It exists so the account screen can state the amount that will
   * actually appear on a statement, and when.
   */
  term?: BillingTerm;
  /**
   * Which provider holds it, so a later migration can tell records apart.
   * `MANUAL_PROVIDER` marks a plan granted by hand, which no provider bills.
   */
  provider: string;
  provider_subscription_id: string;
  status: SubscriptionStatus;
  /** ISO-8601. Absent when the provider did not state one. */
  current_period_end?: string;
  cancel_at_period_end: boolean;
  /**
   * A switch the buyer approved, billed from the next cycle. The renewal at its
   * amount applies it; a cancellation discards it.
   */
  pending_term?: PendingTerm;
  /**
   * ISO-8601 — when the cancellation was first recorded. From then the plan's
   * monthly allowance no longer renews (`allowanceEnded`); the plan itself
   * holds to `current_period_end`. Absent on records cancelled before it
   * existed, which fall back to `updated_at`.
   */
  cancelled_at?: string;
  /**
   * ISO-8601 — when a full refund of the payment for the current period ended
   * the subscription. Set only with `status: 'ended'`; it is what tells the
   * API to stop the provider billing it (`stopRefundedSubscription`).
   */
  refunded_at?: string;
  /** ISO-8601 — when the provider confirmed it no longer bills a refunded record. */
  billing_stopped_at?: string;
  /** ISO-8601 — the provider's next attempt while `past_due`. */
  payment_retry_at?: string;
  /** Increments on every applied change. Absent on records predating it. */
  revision?: number;
  updated_at: string;
}

/** Persistence for subscriptions, keyed by `uid`. Owner-scoped by construction. */
export interface SubscriptionStore {
  get(uid: string): Promise<Subscription | null>;
  /** Writes the record as given — the stored record afterwards is exactly this. */
  upsert(subscription: Subscription): Promise<Subscription>;
  /**
   * A page of the records a provider still bills or may still change —
   * every status but `ended` — ordered by `uid`, after `after`. For the
   * reconcile sweep; at most `limit`.
   */
  listOpen(after: string | null, limit: number): Promise<Subscription[]>;
  /**
   * Refunded records the provider has not yet confirmed it stopped billing
   * (`refunded_at` without `billing_stopped_at`). Few by nature; at most
   * `limit`.
   */
  listBillingToStop(limit: number): Promise<Subscription[]>;
}
