import {
  heldTerm,
  isPurchasablePlan,
  isValidCreditQuantity,
  MANUAL_PROVIDER,
  planTerms,
  PriceMismatchError,
  referralDiscount,
  type BillingTerm,
  type Checkout,
  type CheckoutItem,
  type PaymentEvent,
  type PaymentPort,
  type ReferralStore,
  type Subscription,
  type SubscriptionStore,
  type UsageView,
} from '@resumegraph/core';
import type { ApplyPaymentEvent } from '../payments/apply.js';

/**
 * The billing use-cases, independent of HTTP.
 *
 * Every precondition, every ownership check, and the "apply, then read what the
 * owner now sees" step live here, once. Routes translate a request into a call
 * and a `BillingFailure` into a status code, and nothing else.
 */

export type BillingFailure =
  | { error: 'not_purchasable' | 'unknown_term' | 'invalid_quantity' }
  | { error: 'already_subscribed' | 'already_on_term' | 'already_scheduled' }
  | { error: 'subscription_past_due' | 'cancellation_pending' }
  | { error: 'complimentary' | 'no_active_subscription' | 'not_found' }
  | {
      error: 'price_mismatch';
      catalog_cents: number;
      provider_cents: number;
      currency: string;
    };

export type BillingResult<T> =
  ({ ok: true } & T) | ({ ok: false } & BillingFailure);

const fail = (failure: BillingFailure): { ok: false } & BillingFailure => ({
  ok: false,
  ...failure,
});

export interface BillingServiceDeps {
  port: PaymentPort;
  apply: ApplyPaymentEvent;
  subscriptions: SubscriptionStore;
  usageView: (uid: string) => Promise<UsageView>;
  returnUrl: string;
  cancelUrl: string;
  /** The referral the buyer claimed, for its first-purchase discount (#160). */
  referrals: Pick<ReferralStore, 'get'>;
  now?: () => Date;
}

export function createBillingService(deps: BillingServiceDeps) {
  const { port, apply, subscriptions, usageView } = deps;
  const now = deps.now ?? (() => new Date());

  /** A price guard refusal, with both figures so the operator sees which drifted. */
  async function guarded<T>(
    run: () => Promise<T>,
  ): Promise<BillingResult<{ value: T }>> {
    try {
      return { ok: true, value: await run() };
    } catch (error) {
      if (error instanceof PriceMismatchError) {
        return fail({
          error: 'price_mismatch',
          catalog_cents: error.catalog_cents,
          provider_cents: error.provider_cents,
          currency: error.currency,
        });
      }
      throw error;
    }
  }

  /**
   * Apply what the provider reported, but only if ALL of it is the caller's.
   * A reference comes from the browser; one that resolves to another account
   * must apply nothing at all, not merely the parts that failed the check.
   */
  async function applyOwned(
    uid: string,
    events: PaymentEvent[],
  ): Promise<boolean> {
    if (events.some((event) => event.owner_id !== uid)) return false;
    // In order: an activation must exist before the payment that renews it.
    for (const event of events) await apply(event);
    return true;
  }

  /** The subscription a switch or cancellation may act on, or why not. */
  function actionable(
    subscription: Subscription | null,
  ): BillingFailure | null {
    if (!subscription || subscription.status === 'ended') {
      return { error: 'no_active_subscription' };
    }
    // Held by no provider: asking one to act on it fails.
    if (subscription.provider === MANUAL_PROVIDER) {
      return { error: 'complimentary' };
    }
    if (subscription.cancel_at_period_end) {
      return { error: 'cancellation_pending' };
    }
    return null;
  }

  return {
    async checkout(
      uid: string,
      item: CheckoutItem,
    ): Promise<BillingResult<{ checkout: Checkout }>> {
      if (item.kind === 'credits') {
        /*
         * Refused, never clamped: charging for a quantity the buyer did not
         * name is the one thing a checkout must not do.
         */
        if (!isValidCreditQuantity(item.quantity)) {
          return fail({ error: 'invalid_quantity' });
        }
      } else {
        // Free is cancellation, and a retired plan is held but never sold.
        if (!isPurchasablePlan(item.plan)) {
          return fail({ error: 'not_purchasable' });
        }
        if (!planTerms(item.plan)?.[item.term]) {
          return fail({ error: 'unknown_term' });
        }
        const held = await subscriptions.get(uid);
        /*
         * A past-due subscription is still retrying at the provider. A second
         * one bought now would be billed alongside it the moment a retry
         * succeeds, so the way forward is fixing the payment, not a new plan.
         */
        if (held?.status === 'past_due') {
          return fail({ error: 'subscription_past_due' });
        }
        if (held?.status === 'active' && held.plan === item.plan) {
          return fail({ error: 'already_subscribed' });
        }
      }

      /*
       * The referral discount is decided HERE, never asked for: a referred
       * account that has not paid yet, within its window, on an item the
       * provider can charge at the discount (#160).
       */
      const tier = referralDiscount(await deps.referrals.get(uid), now())?.tier;
      const discounted = tier && port.offersReferralDiscount(item, tier);

      const started = await guarded(() =>
        port.createCheckout({
          owner_id: uid,
          item,
          return_url: deps.returnUrl,
          cancel_url: deps.cancelUrl,
          ...(discounted && { referral_discount: tier }),
        }),
      );
      return started.ok ? { ok: true, checkout: started.value } : started;
    },

    /**
     * The buyer is back from the provider. Reads what the provider now says and
     * applies it at once, so an entitlement does not wait on the notification —
     * which may be seconds behind, and never arrives if we relied on the tab.
     *
     * `applied` for a term change means a switch is now scheduled, since a
     * revision the buyer did not approve still reads as the held plan.
     */
    async confirmReturn(
      uid: string,
      reference: string,
      change?: 'term',
    ): Promise<BillingResult<{ applied: boolean; usage: UsageView }>> {
      const events =
        change === 'term'
          ? [await port.confirmTermChange(reference)].filter(
              (event): event is PaymentEvent => event !== null,
            )
          : await port.confirm(reference);

      if (!(await applyOwned(uid, events))) return fail({ error: 'not_found' });
      const usage = await usageView(uid);
      const applied =
        change === 'term'
          ? usage.subscription?.pending_term !== undefined
          : events.length > 0;
      return { ok: true, applied, usage };
    },

    /**
     * Move the held subscription onto another term of its plan, from the next
     * renewal. A revision of the one subscription, never a second — that would
     * charge the new term while the old period is still paid for.
     *
     * Asking for the held term while a switch is pending revises back, which is
     * how a scheduled switch is undone.
     */
    async switchTerm(
      uid: string,
      term: BillingTerm,
    ): Promise<BillingResult<{ approval_url: string } | { usage: UsageView }>> {
      const subscription = await subscriptions.get(uid);
      const refused = actionable(subscription);
      if (refused) return fail(refused);
      const held = subscription as Subscription;

      // The provider will not revise a subscription it is still collecting on.
      if (held.status === 'past_due') {
        return fail({ error: 'subscription_past_due' });
      }
      if (held.status !== 'active') {
        return fail({ error: 'no_active_subscription' });
      }
      if (!planTerms(held.plan)?.[term]) return fail({ error: 'unknown_term' });
      if (held.pending_term?.term === term) {
        return fail({ error: 'already_scheduled' });
      }
      if (term === heldTerm(held) && !held.pending_term) {
        return fail({ error: 'already_on_term' });
      }

      const started = await guarded(() =>
        port.changeTerm({
          provider_subscription_id: held.provider_subscription_id,
          plan: held.plan,
          term,
          // Told it was a term change, so the return confirms one, not a purchase.
          return_url: `${deps.returnUrl}?change=term`,
          cancel_url: new URL('/plans', deps.returnUrl).toString(),
        }),
      );
      if (!started.ok) return started;
      if (started.value.approval_url) {
        return { ok: true, approval_url: started.value.approval_url };
      }

      // No consent was needed, so the revision is already made: record it now.
      const event = await port.confirmTermChange(held.provider_subscription_id);
      if (event) await applyOwned(uid, [event]);
      return { ok: true, usage: await usageView(uid) };
    },

    /**
     * Cancel at the provider and apply the event its notification will carry,
     * so the screen is right the moment the owner acts and the notification
     * then changes nothing. The plan holds until the period ends.
     */
    async cancel(uid: string): Promise<BillingResult<{ usage: UsageView }>> {
      const subscription = await subscriptions.get(uid);
      const refused = actionable(subscription);
      if (refused) return fail(refused);

      const event = await port.cancelSubscription(
        (subscription as Subscription).provider_subscription_id,
      );
      if (event) await applyOwned(uid, [event]);
      return { ok: true, usage: await usageView(uid) };
    },
  };
}

export type BillingService = ReturnType<typeof createBillingService>;
