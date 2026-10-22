import { Hono, type Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { z } from 'zod';
import {
  BillingTermSchema,
  CREDITS,
  PaymentUnavailableError,
  PlanIdSchema,
  PriceMismatchError,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';
import {
  createBillingService,
  type BillingFailure,
} from '../billing/service.js';

/**
 * The buyer-facing half of payments, as HTTP. Every route here is authenticated
 * and owner-scoped; the provider's own callback lives in `payments-webhook.ts`,
 * outside auth. What each action means is `billing/service.ts`.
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
  .object({
    reference: z.string().min(1),
    /*
     * What the buyer approved. Absent is a purchase; `term` is a revision of a
     * subscription they already hold, which the provider reports differently.
     */
    change: z.literal('term').optional(),
  })
  .strict();

const SwitchRequestSchema = z.object({ term: BillingTermSchema }).strict();

const STATUS: Record<BillingFailure['error'], ContentfulStatusCode> = {
  invalid_quantity: 400,
  not_purchasable: 400,
  unknown_term: 400,
  not_found: 404,
  no_active_subscription: 404,
  already_subscribed: 409,
  already_on_term: 409,
  already_scheduled: 409,
  cancellation_pending: 409,
  complimentary: 409,
  subscription_past_due: 409,
  /*
   * A misconfiguration, not a user error — the buyer did nothing wrong and
   * retrying will not help. Never a checkout they could complete at the wrong
   * price.
   */
  price_mismatch: 503,
};

const MESSAGE: Partial<Record<BillingFailure['error'], string>> = {
  invalid_quantity: `between ${CREDITS.min_quantity} and ${CREDITS.max_quantity} credits`,
  not_purchasable: 'this plan cannot be bought',
  unknown_term: 'this plan does not offer that term',
};

async function refuse(
  c: Context,
  deps: RunsDeps,
  result: { ok: false } & BillingFailure,
) {
  /*
   * A price drift is not the buyer's doing: the catalog and the provider
   * disagree, and only an operator can fix that — so it is reported, with the
   * two figures on the error for whoever reads it.
   */
  if (result.error === 'price_mismatch') {
    await deps.reportFailure(
      new PriceMismatchError(
        result.catalog_cents,
        result.provider_cents,
        result.currency,
      ),
      { process: 'billing.price' },
    );
  }
  const body: Record<string, unknown> = { ...result };
  delete body['ok'];
  const message = MESSAGE[result.error];
  if (message) body['message'] = message;
  return c.json(body, STATUS[result.error]);
}

async function parse<T>(c: Context, schema: z.ZodType<T>) {
  return schema.safeParse(await c.req.json().catch(() => null));
}

const invalid = (c: Context, error: z.ZodError) =>
  c.json({ error: 'invalid_request', issues: error.issues }, 400);

export function billingRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  /** The billing use-cases, or a 503 that names the reason. */
  function billing() {
    if (!deps.payments) throw new PaymentUnavailableError();
    return createBillingService({
      port: deps.payments.port,
      apply: deps.payments.apply,
      subscriptions: deps.subscriptionStore,
      usageView: deps.usageView,
      returnUrl: deps.payments.returnUrl,
      cancelUrl: deps.payments.cancelUrl,
    });
  }

  r.post('/billing/checkout', async (c) => {
    // Who is asking comes first: a guest is refused before anything else (#117).
    const uid = await deps.owner(c);
    const service = billing();
    const parsed = await parse(c, CheckoutRequestSchema);
    if (!parsed.success) return invalid(c, parsed.error);

    const result = await service.checkout(uid, parsed.data.item);
    return result.ok ? c.json(result.checkout) : refuse(c, deps, result);
  });

  r.post('/billing/switch', async (c) => {
    // Who is asking comes first: a guest is refused before anything else (#117).
    const uid = await deps.owner(c);
    const service = billing();
    const parsed = await parse(c, SwitchRequestSchema);
    if (!parsed.success) return invalid(c, parsed.error);

    const result = await service.switchTerm(uid, parsed.data.term);
    if (!result.ok) return refuse(c, deps, result);
    return c.json(
      'approval_url' in result
        ? { approval_url: result.approval_url }
        : { usage: result.usage },
    );
  });

  r.post('/billing/confirm', async (c) => {
    // Who is asking comes first: a guest is refused before anything else (#117).
    const uid = await deps.owner(c);
    const service = billing();
    const parsed = await parse(c, ConfirmRequestSchema);
    if (!parsed.success) return invalid(c, parsed.error);

    const { reference, change } = parsed.data;
    const result = await service.confirmReturn(uid, reference, change);
    if (!result.ok) return refuse(c, deps, result);
    return c.json({ applied: result.applied, usage: result.usage });
  });

  r.post('/billing/cancel', async (c) => {
    // Who is asking comes first: a guest is refused before anything else (#117).
    const uid = await deps.owner(c);
    const service = billing();

    const result = await service.cancel(uid);
    return result.ok
      ? c.json({ usage: result.usage })
      : refuse(c, deps, result);
  });

  r.get('/billing/purchases', async (c) => {
    const uid = await deps.owner(c);
    return c.json({ purchases: await deps.purchaseStore.listByOwner(uid) });
  });

  return r;
}
