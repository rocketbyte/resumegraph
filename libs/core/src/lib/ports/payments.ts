import type { BillingTerm, PlanId } from '../plans.js';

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
      kind: 'payment_refunded';
      provider_reference: string;
    });

export interface PaymentPort {
  /**
   * Start a checkout. Implementations MUST verify that the provider will charge
   * the catalog's price and refuse otherwise — a page advertising one amount
   * while the provider charges another is the failure this guard exists for.
   */
  createCheckout(request: CheckoutRequest): Promise<Checkout>;

  /**
   * Read the current state of an approved checkout from the provider and yield
   * the resulting event, capturing the payment if the provider requires it.
   * Called when the buyer returns, so an entitlement lands without waiting for a
   * notification. Returns null when the checkout has not reached a state worth
   * applying.
   */
  confirm(reference: string): Promise<PaymentEvent | null>;

  /** Request cancellation. Access holds until the paid period ends. */
  cancelSubscription(providerSubscriptionId: string): Promise<void>;

  /**
   * Verify a provider notification and translate it.
   *
   * `raw` MUST be the exact bytes received: verification is a signature over
   * them, and parsing then re-serializing changes key order and spacing and fails
   * the check.
   *
   * Returns null for a **verified** notification the product does not act on — a
   * provider fires dozens of event types, and treating the unrecognized ones as
   * errors would turn the provider's own noise into a retry storm. Implementations
   * MUST throw only when verification itself fails.
   */
  readWebhook(
    raw: string,
    headers: Record<string, string>,
  ): Promise<PaymentEvent | null>;
}
