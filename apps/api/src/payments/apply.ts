import { randomUUID } from 'node:crypto';
import {
  CREDITS,
  planTerms,
  planDetails,
  type PaymentEvent,
  type Purchase,
  type Subscription,
} from '@cvgs/core';
import type { PaymentState, PaymentStateChange } from './state.js';

/**
 * The single place entitlement state changes.
 *
 * Reached identically from the buyer's return (`POST /billing/confirm`) and from
 * the provider's notification (`POST /payments/webhook`). Both paths run —
 * neither is trusted alone — so this must be idempotent, which `PaymentState`
 * provides by pairing the event guard with the effect in one transaction.
 *
 * Returns whether the event was newly applied. `false` means "already applied",
 * which is a success: it is exactly what a provider retry should produce.
 */
export function makeApplyPaymentEvent(
  state: PaymentState,
  provider: string,
  now: () => Date = () => new Date(),
) {
  return async function applyPaymentEvent(
    event: PaymentEvent,
  ): Promise<boolean> {
    const at = now().toISOString();

    switch (event.kind) {
      case 'subscription_activated':
        return state.applyOnce(event.event_id, event.owner_id, () => {
          const plan = planDetails(event.plan);
          /*
           * Absent means monthly. A provider event predating terms describes a
           * monthly subscription, which is what it was — so this is a default,
           * not a guess, and no migration is owed.
           */
          const term = event.term ?? 'monthly';
          const subscription: Subscription = {
            uid: event.owner_id,
            plan: event.plan,
            term,
            provider,
            provider_subscription_id: event.provider_subscription_id,
            status: 'active',
            current_period_end: event.current_period_end,
            // A fresh activation clears a pending cancellation: re-subscribing
            // after cancelling must not leave the account still winding down.
            cancel_at_period_end: false,
            updated_at: at,
          };
          const purchase: Purchase = {
            id: randomUUID(),
            owner_id: event.owner_id,
            item: { kind: 'subscription', plan: event.plan, term },
            /* What was actually charged for this term, not a per-month rate. */
            amount_cents:
              planTerms(event.plan)?.[term]?.billed_cents ?? plan.price_cents,
            currency: plan.currency,
            status: 'completed',
            provider,
            provider_reference: event.provider_subscription_id,
            created_at: at,
          };
          return { subscription, purchase };
        });

      case 'subscription_cancelled':
        return state.applyOnce(
          event.event_id,
          event.owner_id,
          ({ subscription }) => {
            // Nothing recorded to cancel — the guard still records the event, so
            // a retry does not keep re-asking.
            if (!subscription) return {};
            return {
              subscription: {
                ...subscription,
                status: 'cancelled',
                // The plan stays in force: somebody who cancels on day 2 paid
                // for day 30. Only `subscription_ended` drops them.
                cancel_at_period_end: true,
                current_period_end:
                  event.effective_at ?? subscription.current_period_end,
                updated_at: at,
              },
            };
          },
        );

      case 'subscription_ended':
        return state.applyOnce(
          event.event_id,
          event.owner_id,
          ({ subscription }) => {
            if (!subscription) return {};
            return {
              subscription: {
                ...subscription,
                status: 'ended',
                cancel_at_period_end: false,
                updated_at: at,
              },
            };
          },
        );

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
            if (!purchase) return {};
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
