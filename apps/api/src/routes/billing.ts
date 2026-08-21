import { Hono } from 'hono';
import { z } from 'zod';
import {
  BillingTermSchema,
  CREDITS,
  isPurchasablePlan,
  isValidCreditQuantity,
  PaymentUnavailableError,
  planTerms,
  PlanIdSchema,
  PriceMismatchError,
} from '@cvgs/core';
import type { RunsDeps } from '../composition.js';

/**
 * The buyer-facing half of payments. Every route here is authenticated and
 * owner-scoped; the provider's own callback lives in `payments.ts`, outside auth.
 */

const CheckoutRequestSchema = z
  .object({
    /*
     * Each member is `.strict()` too, not just the envelope. An amount smuggled
     * INSIDE `item` would otherwise be silently dropped rather than refused —
     * and a total in a request body is a discount waiting to be typed by hand,
     * so the right answer is 400, not "ignored".
     */
    item: z.discriminatedUnion('kind', [
      z
        .object({
          kind: z.literal('subscription'),
          plan: PlanIdSchema,
          term: BillingTermSchema,
        })
        .strict(),
      /* A quantity, and deliberately no amount: the total is computed server-side. */
      z.object({ kind: z.literal('credits'), quantity: z.int() }).strict(),
    ]),
  })
  .strict();

const ConfirmRequestSchema = z
  .object({ reference: z.string().min(1) })
  .strict();

export function billingRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  /** The payment stack, or a 503 that names the reason. */
  function requirePayments() {
    if (!deps.payments) throw new PaymentUnavailableError();
    return deps.payments;
  }

  r.post('/billing/checkout', async (c) => {
    const payments = requirePayments();
    const uid = await deps.owner(c);

    const parsed = CheckoutRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }
    const { item } = parsed.data;

    if (item.kind === 'credits') {
      /*
       * Bounds live in the catalog, so this is the same number the page and the
       * intent parser enforce. Refused, never clamped: charging for a quantity
       * the buyer did not name is the one thing this route must not do.
       */
      if (!isValidCreditQuantity(item.quantity)) {
        return c.json(
          {
            error: 'invalid_quantity',
            message: `between ${CREDITS.min_quantity} and ${CREDITS.max_quantity} credits`,
          },
          400,
        );
      }
    }

    if (item.kind === 'subscription') {
      /*
       * Free is the absence of a subscription, not a $0 one — downgrading is
       * cancellation, and the provider should never be asked to model it. A
       * RETIRED plan is refused here too: people hold it, nobody new buys it.
       */
      if (!isPurchasablePlan(item.plan)) {
        return c.json(
          { error: 'not_purchasable', message: 'this plan cannot be bought' },
          400,
        );
      }
      if (!planTerms(item.plan)?.[item.term]) {
        return c.json(
          {
            error: 'unknown_term',
            message: 'this plan does not offer that term',
          },
          400,
        );
      }
      const current = await deps.usageView(uid);
      if (
        current.plan === item.plan &&
        current.subscription?.status === 'active'
      ) {
        return c.json({ error: 'already_subscribed' }, 409);
      }
    }

    try {
      const checkout = await payments.port.createCheckout({
        owner_id: uid,
        item,
        return_url: payments.returnUrl,
        cancel_url: payments.cancelUrl,
      });
      return c.json(checkout);
    } catch (error) {
      /*
       * A price mismatch is a misconfiguration, not a user error — the buyer did
       * nothing wrong and retrying will not help. Answered as 503 with both
       * figures so the operator sees which side drifted, and deliberately NOT as
       * a checkout the buyer could complete at the wrong price.
       */
      if (error instanceof PriceMismatchError) {
        return c.json(
          {
            error: 'price_mismatch',
            catalog_cents: error.catalog_cents,
            provider_cents: error.provider_cents,
            currency: error.currency,
          },
          503,
        );
      }
      throw error;
    }
  });

  /**
   * Called when the buyer returns from approval. Reads the outcome from the
   * provider and applies it immediately, so an entitlement lands without waiting
   * for the notification — which may be seconds or minutes behind, and never
   * arrives at all if the buyer's tab is what we relied on.
   */
  r.post('/billing/confirm', async (c) => {
    const payments = requirePayments();
    const uid = await deps.owner(c);

    const parsed = ConfirmRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    const event = await payments.port.confirm(parsed.data.reference);
    /*
     * The reference is supplied by the browser, so the account it resolves to
     * must be checked against the caller. Without this, knowing someone else's
     * reference would apply their purchase to your account.
     */
    if (event && event.owner_id !== uid) {
      return c.json({ error: 'not_found' }, 404);
    }
    if (event) await payments.apply(event);

    return c.json({
      applied: Boolean(event),
      usage: await deps.usageView(uid),
    });
  });

  r.post('/billing/cancel', async (c) => {
    const payments = requirePayments();
    const uid = await deps.owner(c);

    const subscription = await deps.subscriptionStore.get(uid);
    if (!subscription || subscription.status === 'ended') {
      return c.json({ error: 'no_active_subscription' }, 404);
    }

    await payments.port.cancelSubscription(
      subscription.provider_subscription_id,
    );
    /*
     * Marked pending locally rather than waiting for the notification, so the
     * screen tells the truth the moment the user acts. The plan stays in force —
     * cancelling on day 2 does not forfeit day 30 — until `subscription_ended`.
     */
    await deps.subscriptionStore.upsert({
      ...subscription,
      status: 'cancelled',
      cancel_at_period_end: true,
      updated_at: new Date().toISOString(),
    });

    return c.json({ usage: await deps.usageView(uid) });
  });

  r.get('/billing/purchases', async (c) => {
    const uid = await deps.owner(c);
    return c.json({ purchases: await deps.purchaseStore.listByOwner(uid) });
  });

  return r;
}
