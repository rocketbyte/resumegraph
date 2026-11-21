import type { BillingTerm, PlanId, SubscriptionStatus } from '../plans.js';
import type { DiscountTier } from '../referral.js';

/**
 * The payment provider, as the domain sees it.
 *
 * Nothing in this file names a provider, a provider event, or a provider
 * identifier format. That is the whole point: `readWebhook` is where
 * provider-independence is won or lost, because it is the one place a provider's
 * vocabulary would otherwise leak inward. It takes bytes and returns a
 * `PaymentEvent` from a closed union the domain defines, so adding a second
 * provider is an adapter plus a configuration mapping — not a refactor.
 *
 * Provider plan identifiers are adapter configuration and never appear here or in
 * the catalog.
 */

/**
 * What is being bought. A plan recurs on its term; credits are a single charge.
 *
 * The credit branch carries a QUANTITY and no amount. The amount is derived
 * server-side from the catalog — a total in a request body is a discount waiting
 * to be typed by hand.
 */
export type CheckoutItem =
  | { kind: 'subscription'; plan: PlanId; term: BillingTerm }
  | { kind: 'credits'; quantity: number };

export interface CheckoutRequest {
  /**
   * The buying account. This is the ONLY account data sent to the provider — no
   * resume text, no interview answer, no profile name. Adapters pass it through
   * a provider field that is echoed back on notifications, so an incoming event
   * resolves to an account without a table of pending checkouts.
   */
  owner_id: string;
  item: CheckoutItem;
  /** Where the provider returns the buyer after approval, and after they cancel. */
  return_url: string;
  cancel_url: string;
  /**
   * The buyer is a referred account owed the referral discount on this, its
   * first payment after entering a code (#160), at this tier. A tier, never a
   * percentage or an amount: the adapter takes the figure from `REFERRAL` and
   * the catalog, so there is no number here for anyone to choose. Set only by
   * the server, only when `offersReferralDiscount(item, tier)` holds.
   */
  referral_discount?: DiscountTier;
}

/**
 * A started checkout, offering BOTH ways to finish it.
 *
 * The two fields are one checkout described twice, not two checkouts. A buyer
 * who begins in the page and finishes on the provider's site is charged once —
 * `event_id` is derived so the same outcome reached by two paths collapses to
 * one application.
 *
 * Both are REQUIRED. An adapter that returned only `approval_url` would break
 * in-page checkout without failing anything else, so the obligation is stated
 * here rather than left to whichever adapter happens to satisfy it.
 */
export interface Checkout {
  /**
   * The provider's reference for this checkout.
   *
   * Echoed back on return, AND the handle the buyer completes against inside
   * the product's own page. What it identifies is the provider's business —
   * callers pass it to the provider's client and never parse it.
   */
  reference: string;
  /** Where to send the buyer to approve on the provider's own site instead. */
  approval_url: string;
}

/** Move an existing subscription onto another term of the plan it holds. */
export interface TermChangeRequest {
  provider_subscription_id: string;
  plan: PlanId;
  term: BillingTerm;
  /** Where the provider returns the buyer after approving, and after declining. */
  return_url: string;
  cancel_url: string;
}

/**
 * A started term change. `approval_url` is absent when the provider needs no
 * consent (a subscription paid directly by card) — the change is then already
 * made, and the caller confirms it at once.
 */
export interface TermChange {
  approval_url?: string;
}

/**
 * Fields every event carries.
 *
 * `event_id` is what makes applying idempotent. It MUST be derived so that the
 * same underlying outcome reached by two paths — the buyer returning, and the
 * provider notifying — produces the same id, because both paths run and whichever
 * lands second must change nothing.
 */
interface PaymentEventBase {
  event_id: string;
  owner_id: string;
}

export type PaymentEvent =
  | (PaymentEventBase & {
      kind: 'subscription_activated';
      plan: PlanId;
      /** How it is paid for. Absent on records predating terms — they are monthly. */
      term?: BillingTerm;
      provider_subscription_id: string;
      /** ISO-8601. Absent when the provider did not state one. */
      current_period_end?: string;
    })
  | (PaymentEventBase & {
      /*
       * Money moved on a subscription: its first charge or a renewal. This, not
       * the activation, is what records a purchase — keyed by the provider's
       * payment reference, so the return and the notification record one.
       */
      kind: 'subscription_payment_received';
      provider_subscription_id: string;
      plan: PlanId;
      /** The term the provider plan maps to; the amount decides when it can. */
      term?: BillingTerm;
      amount_cents: number;
      currency: string;
      /** The provider's payment id. */
      provider_reference: string;
      /** ISO-8601 — the next charge, as the provider states it after this one. */
      current_period_end?: string;
    })
  | (PaymentEventBase & {
      /* A charge failed; the provider retries before it suspends. */
      kind: 'subscription_payment_failed';
      provider_subscription_id: string;
      /** ISO-8601 — the provider's next attempt, when it states one. */
      retry_at?: string;
    })
  | (PaymentEventBase & {
      /*
       * The buyer approved a revision onto another term of the same plan. It is
       * PENDING: the provider bills it from the next cycle, and the renewal at
       * the new amount is what applies it. Nothing is charged now.
       */
      kind: 'subscription_term_change_scheduled';
      provider_subscription_id: string;
      term: BillingTerm;
    })
  | (PaymentEventBase & {
      /* The provider stopped charging after repeated failures. Recoverable. */
      kind: 'subscription_suspended';
      provider_subscription_id: string;
    })
  | (PaymentEventBase & {
      /*
       * The provider's current state, read to reconcile a record that stopped
       * hearing notifications. Keyed by that state, so a repeat of the same
       * snapshot is a replay and a renewal since is not.
       */
      kind: 'subscription_synced';
      provider_subscription_id: string;
      status: SubscriptionStatus;
      current_period_end?: string;
    })
  | (PaymentEventBase & {
      kind: 'subscription_cancelled';
      provider_subscription_id: string;
      /** ISO-8601 — when access actually ends. The plan holds until then. */
      effective_at?: string;
    })
  | (PaymentEventBase & {
      kind: 'subscription_ended';
      provider_subscription_id: string;
    })
  | (PaymentEventBase & {
      kind: 'credits_purchased';
      credits: number;
      amount_cents: number;
      provider_reference: string;
    })
  | (PaymentEventBase & {
      /* A refund or reversal. The reference is the ORIGINAL payment's. */
      kind: 'payment_refunded';
      provider_reference: string;
    });

export interface PaymentPort {
  /**
   * Whether a checkout of `item` can be charged at the referral discount (#160).
   * False where the provider has no discounted plan configured for it — then
   * the item is sold at its normal price and no surface promises otherwise.
   */
  offersReferralDiscount(item: CheckoutItem, tier: DiscountTier): boolean;

  /**
   * Start a checkout. Implementations MUST verify that the provider will charge
   * the catalog's price and refuse otherwise — a page advertising one amount
   * while the provider charges another is the failure this guard exists for.
   */
  createCheckout(request: CheckoutRequest): Promise<Checkout>;

  /**
   * Read the current state of an approved checkout from the provider and yield
   * every fact it establishes — an activation and the payments already taken,
   * or a captured order — capturing the payment if the provider requires it.
   * Called when the buyer returns, so an entitlement lands without waiting for a
   * notification. Empty when the checkout has not reached a state worth
   * applying. Throws `PaymentDeclinedError` when the provider refused the
   * funding source, so the buyer can be offered another one.
   */
  confirm(reference: string): Promise<PaymentEvent[]>;

  /**
   * Revise the subscription onto the provider plan for another term. Never a
   * second subscription: that would charge the new term while the old one's
   * period is still paid for. The provider bills the new term from the next
   * renewal. Implementations MUST apply the same price guard as checkout.
   * Revising onto the held term's plan undoes a pending switch.
   */
  changeTerm(request: TermChangeRequest): Promise<TermChange>;

  /**
   * Read the subscription after a term change and yield the term it was revised
   * onto, or null when it is not active on a known plan.
   */
  confirmTermChange(
    providerSubscriptionId: string,
  ): Promise<PaymentEvent | null>;

  /**
   * The subscription's current state at the provider, for reconciling a record
   * whose notifications were missed: its state first, then every completed
   * payment on it, so a missed renewal is recorded as a purchase too. Applying
   * them is idempotent — a payment already recorded changes nothing. Null when
   * the provider does not know it — a record made against another provider
   * environment, or one it has purged — which the caller reports.
   */
  syncSubscription(
    providerSubscriptionId: string,
  ): Promise<PaymentEvent[] | null>;

  /**
   * What is wrong with the provider's notification setup, as short codes
   * (`not_registered`, `missing:<event type>`); empty when every notification
   * the product acts on is subscribed. Checked by the reconcile sweep, so a
   * webhook that stops listening is reported rather than discovered.
   */
  notificationGaps(): Promise<string[]>;

  /**
   * Request cancellation, and yield the same event the provider's cancellation
   * notification will, so applying both changes the record once. Access holds
   * until the paid period ends.
   */
  cancelSubscription(
    providerSubscriptionId: string,
    /** Why — recorded at the provider. A refund ends billing as a cancellation does. */
    reason?: 'owner' | 'refunded',
  ): Promise<PaymentEvent | null>;

  /**
   * Verify a provider notification and translate it.
   *
   * `raw` MUST be the exact bytes received: verification is a signature over
   * them, and parsing then re-serializing changes key order and spacing and fails
   * the check.
   *
   * Returns null for a **verified** notification the product does not act on — a
   * provider fires dozens of event types, and treating the unrecognized ones as
   * errors would turn the provider's own noise into a retry storm.
   *
   * Throws `WebhookVerificationError` when verification fails, and
   * `UnmappedPaymentNotificationError` for a verified notification of a type
   * the product DOES act on that cannot be applied — no account on it, or a
   * provider plan the configuration does not know. Dropping those silently is
   * how somebody pays and never gets the plan.
   */
  readWebhook(
    raw: string,
    headers: Record<string, string>,
  ): Promise<PaymentEvent | null>;
}
