import Stripe from 'stripe';
import type { BillingPort } from '@cvgs/core';

/**
 * `BillingPort` backed by Stripe metered billing. The Stripe SDK appears ONLY
 * here. Reports one meter event per run keyed on the user's Stripe customer id
 * (uid used as the mapping key until real customer wiring lands).
 */
export function createStripeBilling(
  apiKey = process.env['STRIPE_SECRET_KEY'],
): BillingPort {
  const stripe = new Stripe(apiKey ?? '');
  return {
    async reportUsage(uid: string, quantity: number): Promise<void> {
      await stripe.billing.meterEvents.create({
        event_name: 'cvgs_run',
        payload: {
          stripe_customer_id: uid,
          value: String(quantity),
        },
      });
    },
  };
}

/** No-op billing: keeps dev/offline and the test graph free of Stripe. */
export const noopBilling: BillingPort = {
  async reportUsage(): Promise<void> {
    /* no-op */
  },
};
