import { randomUUID } from 'node:crypto';
import {
  CREDITS,
  isSubscriptionEvent,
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
    return change;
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
        return state.applyOnce(event.event_id, event.owner_id, ({ usage }) => {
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
          return {
            usage: {
              ...usage,
              credit_balance: usage.credit_balance + event.credits,
            },
            purchase,
          };
        });

      case 'payment_refunded':
        return state.applyOnce(
          event.event_id,
          event.owner_id,
          ({ usage, purchase }) => {
            if (!purchase || purchase.status === 'refunded') return {};
            const change: PaymentStateChange = {
              updated_purchase: { ...purchase, status: 'refunded' },
            };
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
