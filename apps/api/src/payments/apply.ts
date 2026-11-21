import { randomUUID } from 'node:crypto';
import {
  commissionFor,
  CREDITS,
  isSubscriptionEvent,
  refundSubscription,
  termForAmount,
  transitionSubscription,
  type PaymentEvent,
  type Purchase,
  type SubscriptionEvent,
} from '@resumegraph/core';
import type {
  PaymentState,
  PaymentStateChange,
  PaymentStateSnapshot,
} from './state.js';

/**
 * Adds what a newly recorded purchase owes a referrer (#160): its commission,
 * and the referral's first payment when this is it. Part of the same change as
 * the purchase, so the two are written together or not at all — a commission
 * exists exactly when its purchase does.
 */
function withCommission(
  change: PaymentStateChange,
  current: PaymentStateSnapshot,
): PaymentStateChange {
  const purchase = change.purchase;
  const referral = current.referral;
  if (!purchase || !referral) return change;
  const commission = commissionFor(referral, purchase);
  return {
    ...change,
    ...(commission && { commission }),
    ...(!referral.first_paid_at && {
      referral: { ...referral, first_paid_at: purchase.created_at },
    }),
  };
}

/**
 * The single place entitlement state changes.
 *
 * Reached identically from the buyer's return, the provider's notification,
 * the owner's own cancellation, and reconciliation. All of them run — none is
 * trusted alone — so this must be idempotent, which `PaymentState` provides by
 * pairing the event guard with the effect in one transaction.
 *
 * HOW a subscription changes is the lifecycle's business (`libs/core`); this
 * only adds what the lifecycle cannot know: that money moved, and so a
 * purchase is owed.
 *
 * Returns whether the event was newly applied. `false` means "already applied",
 * which is a success: it is exactly what a provider retry should produce.
 */
export function makeApplyPaymentEvent(
  state: PaymentState,
  provider: string,
  now: () => Date = () => new Date(),
) {
  function subscriptionChange(
    event: SubscriptionEvent,
    current: PaymentStateSnapshot,
    at: string,
  ): PaymentStateChange {
    const outcome = transitionSubscription(current.subscription, event, {
      at,
      provider,
    });
    const change: PaymentStateChange = outcome.applied
      ? { subscription: outcome.next }
      : {};

    /*
     * Money moved, whatever the lifecycle made of it — a first charge can be
     * notified before its activation. Recorded once: the return and the
     * notification report it under one reference, and whichever lands second
     * finds it already there.
     */
    if (event.kind === 'subscription_payment_received' && !current.purchase) {
      change.purchase = {
        id: randomUUID(),
        owner_id: event.owner_id,
        item: {
          kind: 'subscription',
          plan: event.plan,
          term:
            termForAmount(event.plan, event.amount_cents) ??
            event.term ??
            'monthly',
        },
        amount_cents: event.amount_cents,
        currency: event.currency,
        status: 'completed',
        provider,
        provider_reference: event.provider_reference,
        created_at: at,
      };
    }
    return withCommission(change, current);
  }

  return async function applyPaymentEvent(
    event: PaymentEvent,
  ): Promise<boolean> {
    const at = now().toISOString();

    if (isSubscriptionEvent(event)) {
      return state.applyOnce(
        event.event_id,
        event.owner_id,
        (current) => subscriptionChange(event, current, at),
        event.kind === 'subscription_payment_received'
          ? { purchaseByReference: event.provider_reference }
          : undefined,
      );
    }

    switch (event.kind) {
      case 'credits_purchased':
        return state.applyOnce(event.event_id, event.owner_id, (current) => {
          const { usage } = current;
          const purchase: Purchase = {
            id: randomUUID(),
            owner_id: event.owner_id,
            item: { kind: 'credits', quantity: event.credits },
            amount_cents: event.amount_cents,
            currency: CREDITS.currency,
            status: 'completed',
            provider,
            provider_reference: event.provider_reference,
            created_at: at,
          };
          return withCommission(
            {
              usage: {
                ...usage,
                credit_balance: usage.credit_balance + event.credits,
              },
              purchase,
            },
            current,
          );
        });

      case 'payment_refunded':
        return state.applyOnce(
          event.event_id,
          event.owner_id,
          ({ usage, purchase, commission, subscription }) => {
            if (!purchase || purchase.status === 'refunded') return {};
            const change: PaymentStateChange = {
              updated_purchase: { ...purchase, status: 'refunded' },
            };
            /*
             * A refunded subscription payment buys nothing: when it paid for
             * the current period, the plan ends now (`refundSubscription`).
             * Written with the refund, so the two cannot disagree.
             */
            const ended = refundSubscription(subscription, purchase, at);
            if (ended) change.subscription = ended;
            /*
             * Money we did not keep earns nothing (#160). Reversed in the same
             * write as the refund; one already paid out stays paid and is taken
             * from the next payout.
             */
            if (commission && commission.status !== 'reversed') {
              change.commission = {
                ...commission,
                status: 'reversed',
                reversed_at: at,
              };
            }
            // Reverse only what a refund can reverse. Clamped at zero: a user who
            // already spent the credit is not pushed into a negative balance that
            // would silently eat their next allowance.
            if (purchase.item.kind === 'credits') {
              const credits = purchase.item.quantity;
              change.usage = {
                ...usage,
                credit_balance: Math.max(0, usage.credit_balance - credits),
              };
            }
            return change;
          },
          { purchaseByReference: event.provider_reference },
        );
    }
  };
}

export type ApplyPaymentEvent = ReturnType<typeof makeApplyPaymentEvent>;
