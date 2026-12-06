import { describe, expect, it } from 'vitest';
import {
  BRAND_NAME,
  PaymentDeclinedError,
  PriceMismatchError,
  WebhookVerificationError,
  type PaymentPort,
} from '@resumegraph/core';
import { PayPalError, type PayPalClient, type PayPalConfig } from './client.js';
import { createPayPalPayments } from './payments.js';

const config: PayPalConfig = {
  clientId: 'id',
  clientSecret: 'secret',
  webhookId: 'WH-TEST',
  baseUrl: 'https://api-m.sandbox.paypal.com',
};

/*
 * Keyed by plan AND term: each term is its own PayPal plan, because a provider
 * plan carries its own billing interval and amount.
 */
const PLAN_IDS = {
  'pro:monthly': 'P-PRO-M',
  'pro:quarterly': 'P-PRO-Q',
  'pro:annual': 'P-PRO-A',
  'starter:monthly': 'P-STARTER',
};

interface Call {
  method: string;
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
}

/**
 * A fake at the client boundary rather than at `fetch`. The client is already an
 * injected interface, and what these tests are about is the translation between
 * PayPal's vocabulary and the domain's — not HTTP.
 */
function fakeClient(routes: Record<string, unknown>): PayPalClient & {
  calls: Call[];
} {
  const calls: Call[] = [];
  return {
    calls,
    config,
    async request<T>(
      method: string,
      path: string,
      body?: unknown,
      headers?: Record<string, string>,
    ): Promise<T> {
      calls.push({ method, path, body, headers });
      const key = `${method} ${path.split('?')[0]}`;
      if (!(key in routes)) throw new Error(`unstubbed: ${key}`);
      /* A `Responses` stub answers each call with its next value, in order. */
      const stub = routes[key];
      const value = stub instanceof Responses ? stub.next() : stub;
      if (value instanceof Error) throw value;
      return value as T;
    },
  };
}

/** Successive answers to one route, for a call that must see state change. */
class Responses {
  constructor(private readonly values: unknown[]) {}
  next(): unknown {
    if (this.values.length > 1) return this.values.shift();
    return this.values[0];
  }
}

/** A 422 the way PayPal words a business refusal. */
const refusal = (path: string, issue: string) =>
  new PayPalError(
    422,
    JSON.stringify({ name: 'UNPROCESSABLE_ENTITY', details: [{ issue }] }),
    path,
  );

/** A plan priced to match the catalog's Starter ($20 USD). */
/** Pro quarterly bills $71.85 for the quarter — the TERM's amount, not a rate. */
const matchingProQuarterly = {
  billing_cycles: [
    {
      tenure_type: 'REGULAR',
      pricing_scheme: { fixed_price: { value: '71.85', currency_code: 'USD' } },
    },
  ],
};

const verified = { verification_status: 'SUCCESS' };

describe('checkout', () => {
  it('creates a subscription carrying the uid in custom_id', async () => {
    const client = fakeClient({
      'GET /v1/billing/plans/P-PRO-Q': matchingProQuarterly,
      'POST /v1/billing/subscriptions': {
        id: 'I-ABC',
        links: [
          { rel: 'self', href: 'https://paypal.test/self' },
          { rel: 'approve', href: 'https://paypal.test/approve' },
        ],
      },
    });
    const port = createPayPalPayments(client, PLAN_IDS);

    const checkout = await port.createCheckout({
      owner_id: 'uid-1',
      item: { kind: 'subscription', plan: 'pro', term: 'quarterly' },
      return_url: 'https://app.test/billing/return',
      cancel_url: 'https://app.test/settings',
    });

    expect(checkout).toEqual({
      reference: 'I-ABC',
      approval_url: 'https://paypal.test/approve',
    });
    const created = client.calls.find(
      (c) => c.path === '/v1/billing/subscriptions',
    );
    // The uid rides in custom_id — this is what makes a pending-checkout table
    // unnecessary and lets a webhook resolve to an account on its own.
    expect((created?.body as { custom_id: string }).custom_id).toBe('uid-1');
  });

  it('refuses when the provider price differs from the catalog', async () => {
    const client = fakeClient({
      'GET /v1/billing/plans/P-PRO-Q': {
        billing_cycles: [
          {
            tenure_type: 'REGULAR',
            pricing_scheme: {
              fixed_price: { value: '19.00', currency_code: 'USD' },
            },
          },
        ],
      },
    });
    const port = createPayPalPayments(client, PLAN_IDS);

    await expect(
      port.createCheckout({
        owner_id: 'uid-1',
        item: { kind: 'subscription', plan: 'pro', term: 'quarterly' },
        return_url: 'https://app.test/r',
        cancel_url: 'https://app.test/c',
      }),
    ).rejects.toBeInstanceOf(PriceMismatchError);

    // And no checkout was created at the provider — the buyer must never reach
    // an approval screen showing a price the page did not advertise.
    expect(
      client.calls.some((c) => c.path === '/v1/billing/subscriptions'),
    ).toBe(false);
  });

  it('refuses on a currency mismatch even when the number matches', async () => {
    const client = fakeClient({
      'GET /v1/billing/plans/P-PRO-Q': {
        billing_cycles: [
          {
            tenure_type: 'REGULAR',
            pricing_scheme: {
              fixed_price: { value: '71.85', currency_code: 'EUR' },
            },
          },
        ],
      },
    });
    await expect(
      createPayPalPayments(client, PLAN_IDS).createCheckout({
        owner_id: 'uid-1',
        item: { kind: 'subscription', plan: 'pro', term: 'quarterly' },
        return_url: 'https://app.test/r',
        cancel_url: 'https://app.test/c',
      }),
    ).rejects.toBeInstanceOf(PriceMismatchError);
  });

  it('compares against the term billed amount, not a per-month rate', async () => {
    /*
     * The failure this guards: an annual plan checked against $29.95 mismatches
     * every time and refuses every legitimate purchase.
     */
    const client = fakeClient({
      'GET /v1/billing/plans/P-PRO-A': {
        billing_cycles: [
          {
            tenure_type: 'REGULAR',
            pricing_scheme: {
              fixed_price: { value: '239.40', currency_code: 'USD' },
            },
          },
        ],
      },
      'POST /v1/billing/subscriptions': {
        id: 'I-YEAR',
        links: [{ rel: 'approve', href: 'https://paypal.test/approve' }],
      },
    });

    const checkout = await createPayPalPayments(
      client,
      PLAN_IDS,
    ).createCheckout({
      owner_id: 'uid-1',
      item: { kind: 'subscription', plan: 'pro', term: 'annual' },
      return_url: 'https://app.test/r',
      cancel_url: 'https://app.test/c',
    });
    expect(checkout.reference).toBe('I-YEAR');
  });

  it('creates a credit order carrying uid and quantity', async () => {
    const client = fakeClient({
      'POST /v2/checkout/orders': {
        id: 'ORDER-1',
        links: [
          { rel: 'self', href: 'https://paypal.test/self' },
          { rel: 'payer-action', href: 'https://paypal.test/pay' },
        ],
      },
    });

    const checkout = await createPayPalPayments(
      client,
      PLAN_IDS,
    ).createCheckout({
      owner_id: 'uid-1',
      item: { kind: 'credits', quantity: 50 },
      return_url: 'https://app.test/billing/return',
      cancel_url: 'https://app.test/settings',
    });

    /* Both completion routes, together: `reference` is what the in-page SDK
       completes against, `approval_url` the provider-site fallback — and it
       is the link the buyer pays on, never `self`. */
    expect(checkout).toEqual({
      reference: 'ORDER-1',
      approval_url: 'https://paypal.test/pay',
    });
    const unit = (
      client.calls[0].body as {
        purchase_units: { custom_id: string; amount: { value: string } }[];
      }
    ).purchase_units[0];
    /*
     * The quantity rides alongside the uid. It is what the buyer is owed, and
     * recovering it by dividing the captured amount by the unit price would
     * silently change every past purchase the day the unit price moves.
     */
    expect(unit.custom_id).toBe('uid-1:50');
    // 50 credits at the band price, computed from the catalog — never sent by the client.
    expect(unit.amount.value).toBe('30.00');
  });
});

describe('the referral discount (#160)', () => {
  const REFERRAL_IDS = {
    ...PLAN_IDS,
    'pro:monthly:referral': 'P-PRO-M-REF',
    'pro:monthly:referral:half': 'P-PRO-M-REF-HALF',
  };
  /** $29.95 a month, the first month at $23.96 (20% off) or $26.95 (10%). */
  const referralPlan = (trial: string) => ({
    billing_cycles: [
      {
        tenure_type: 'TRIAL',
        total_cycles: 1,
        pricing_scheme: { fixed_price: { value: trial, currency_code: 'USD' } },
      },
      {
        tenure_type: 'REGULAR',
        total_cycles: 0,
        pricing_scheme: {
          fixed_price: { value: '29.95', currency_code: 'USD' },
        },
      },
    ],
  });
  const request = {
    owner_id: 'uid-1',
    return_url: 'https://app.test/billing/return',
    cancel_url: 'https://app.test/settings',
    referral_discount: 'full' as const,
  };

  it('charges the discounted credit total and subscribes to the plan for the tier', async () => {
    const client = fakeClient({
      'POST /v2/checkout/orders': {
        id: 'ORDER-2',
        links: [{ rel: 'payer-action', href: 'https://paypal.test/pay' }],
      },
      'GET /v1/billing/plans/P-PRO-M-REF': referralPlan('23.96'),
      'GET /v1/billing/plans/P-PRO-M-REF-HALF': referralPlan('26.95'),
      'POST /v1/billing/subscriptions': {
        id: 'I-REF',
        links: [{ rel: 'approve', href: 'https://paypal.test/approve' }],
      },
    });
    const port = createPayPalPayments(client, REFERRAL_IDS);

    await port.createCheckout({
      ...request,
      item: { kind: 'credits', quantity: 50 },
    });
    const total = () =>
      (
        client.calls.at(-1)?.body as {
          purchase_units: { amount: { value: string } }[];
        }
      ).purchase_units[0].amount.value;
    // $30.00 less 15%.
    expect(total()).toBe('25.50');
    await port.createCheckout({
      ...request,
      referral_discount: 'half',
      item: { kind: 'credits', quantity: 50 },
    });
    // $30.00 less 7.5%.
    expect(total()).toBe('27.75');

    await port.createCheckout({
      ...request,
      item: { kind: 'subscription', plan: 'pro', term: 'monthly' },
    });
    expect(client.calls.at(-1)?.body).toMatchObject({
      plan_id: 'P-PRO-M-REF',
    });
    await port.createCheckout({
      ...request,
      referral_discount: 'half',
      item: { kind: 'subscription', plan: 'pro', term: 'monthly' },
    });
    expect(client.calls.at(-1)?.body).toMatchObject({
      plan_id: 'P-PRO-M-REF-HALF',
    });
    // Offered only where a referral plan is configured for that tier.
    expect(
      port.offersReferralDiscount(
        { kind: 'subscription', plan: 'pro', term: 'quarterly' },
        'full',
      ),
    ).toBe(false);
  });

  it('refuses a referral plan whose first cycle is not the discounted price', async () => {
    const client = fakeClient({
      'GET /v1/billing/plans/P-PRO-M-REF': referralPlan('19.95'),
    });
    const port = createPayPalPayments(client, REFERRAL_IDS);

    await expect(
      port.createCheckout({
        ...request,
        item: { kind: 'subscription', plan: 'pro', term: 'monthly' },
      }),
    ).rejects.toBeInstanceOf(PriceMismatchError);
    expect(
      client.calls.some((c) => c.path === '/v1/billing/subscriptions'),
    ).toBe(false);
  });
});

describe('webhook translation', () => {
  const headers = {
    'paypal-auth-algo': 'SHA256withRSA',
    'paypal-cert-url': 'https://paypal.test/cert',
    'paypal-transmission-id': 'tx-1',
    'paypal-transmission-sig': 'sig-1',
    'paypal-transmission-time': '2026-07-28T00:00:00Z',
  };

  const port = (routes: Record<string, unknown>) =>
    createPayPalPayments(fakeClient(routes), PLAN_IDS);

  it('verifies against the raw bytes, not a re-serialized copy', async () => {
    const client = fakeClient({
      'POST /v1/notifications/verify-webhook-signature': verified,
    });
    // Deliberately odd spacing and key order: re-serializing would normalize
    // both and the signature would not verify.
    const raw = '{  "event_type":"UNHANDLED.TYPE",\n  "resource":{"id":"x"} }';

    await createPayPalPayments(client, PLAN_IDS).readWebhook(raw, headers);

    const body = client.calls[0].body as string;
    expect(typeof body).toBe('string');
    expect(body).toContain(raw);
    expect(body).toContain('"webhook_id":"WH-TEST"');
  });

  it('rejects a request with no signature headers without asking PayPal', async () => {
    // The case a curl at the public endpoint produces. Two things matter: it
    // must be a verification failure (401, unreported) and not an
    // infrastructure fault (500, reported, redelivered 25 times), and it must
    // not burn a provider round-trip on traffic that cannot possibly verify.
    const client = fakeClient({});
    await expect(
      createPayPalPayments(client, PLAN_IDS).readWebhook('{}', {}),
    ).rejects.toBeInstanceOf(WebhookVerificationError);
    expect(client.calls).toHaveLength(0);
  });

  it('treats a rejected verification request as a failure, not an outage', async () => {
    // PayPal answers a malformed verification request with 400. Rethrowing that
    // as-is would 500 the route and earn a retry storm for a forgery.
    const client = fakeClient({
      'POST /v1/notifications/verify-webhook-signature': new PayPalError(
        400,
        'bad request',
        '/v1/notifications/verify-webhook-signature',
      ),
    });
    await expect(
      createPayPalPayments(client, PLAN_IDS).readWebhook('{}', headers),
    ).rejects.toBeInstanceOf(WebhookVerificationError);
  });

  it('lets a provider outage surface as a fault so the notification is retried', async () => {
    // The opposite case: a 5xx means we could not check a possibly-real
    // notification. That must 500 so PayPal redelivers it.
    const client = fakeClient({
      'POST /v1/notifications/verify-webhook-signature': new PayPalError(
        503,
        'unavailable',
        '/v1/notifications/verify-webhook-signature',
      ),
    });
    await expect(
      createPayPalPayments(client, PLAN_IDS).readWebhook('{}', headers),
    ).rejects.toBeInstanceOf(PayPalError);
  });

  it('throws when the signature does not verify', async () => {
    await expect(
      port({
        'POST /v1/notifications/verify-webhook-signature': {
          verification_status: 'FAILURE',
        },
      }).readWebhook('{"event_type":"X"}', headers),
    ).rejects.toBeInstanceOf(WebhookVerificationError);
  });

  it('maps an activation to a subscription_activated event', async () => {
    const raw = JSON.stringify({
      event_type: 'BILLING.SUBSCRIPTION.ACTIVATED',
      resource: {
        id: 'I-ABC',
        plan_id: 'P-PRO-Q',
        custom_id: 'uid-1',
        billing_info: { next_billing_time: '2026-08-28T00:00:00Z' },
      },
    });

    const event = await port({
      'POST /v1/notifications/verify-webhook-signature': verified,
    }).readWebhook(raw, headers);

    expect(event).toEqual({
      kind: 'subscription_activated',
      event_id: 'sub:I-ABC:active',
      owner_id: 'uid-1',
      plan: 'pro',
      term: 'quarterly',
      provider_subscription_id: 'I-ABC',
      current_period_end: '2026-08-28T00:00:00Z',
    });
  });

  it('maps cancellation, suspension and expiry', async () => {
    const build = (event_type: string) =>
      JSON.stringify({
        event_type,
        resource: { id: 'I-ABC', plan_id: 'P-PRO-Q', custom_id: 'uid-1' },
      });
    const p = port({
      'POST /v1/notifications/verify-webhook-signature': verified,
    });

    expect(
      (await p.readWebhook(build('BILLING.SUBSCRIPTION.CANCELLED'), headers))
        ?.kind,
    ).toBe('subscription_cancelled');
    // Suspended is recoverable, so it is NOT the terminal "ended".
    expect(
      (await p.readWebhook(build('BILLING.SUBSCRIPTION.SUSPENDED'), headers))
        ?.kind,
    ).toBe('subscription_suspended');
    expect(
      (await p.readWebhook(build('BILLING.SUBSCRIPTION.EXPIRED'), headers))
        ?.kind,
    ).toBe('subscription_ended');
  });

  it('maps a capture to a credits purchase with the quantity it names', async () => {
    const raw = JSON.stringify({
      event_type: 'PAYMENT.CAPTURE.COMPLETED',
      resource: {
        id: 'CAP-1',
        custom_id: 'uid-1:50',
        amount: { value: '19.50', currency_code: 'USD' },
      },
    });

    const event = await port({
      'POST /v1/notifications/verify-webhook-signature': verified,
    }).readWebhook(raw, headers);

    expect(event).toEqual({
      kind: 'credits_purchased',
      event_id: 'cap:CAP-1:completed',
      owner_id: 'uid-1',
      // Taken from the reference, not derived by dividing the amount by the
      // unit price — that would rewrite history the day the price moves.
      credits: 50,
      amount_cents: 1950,
      provider_reference: 'CAP-1',
    });
  });

  it('schedules the term a subscription update now points at, re-read from the provider', async () => {
    const current = {
      id: 'I-ABC',
      status: 'ACTIVE',
      plan_id: 'P-PRO-A',
      custom_id: 'uid-1',
      update_time: '2026-09-18T10:00:00Z',
    };
    const raw = JSON.stringify({
      event_type: 'BILLING.SUBSCRIPTION.UPDATED',
      // A retried notification can describe a state since left behind.
      resource: { ...current, plan_id: 'P-PRO-M' },
    });
    const event = await port({
      'POST /v1/notifications/verify-webhook-signature': verified,
      'GET /v1/billing/subscriptions/I-ABC': current,
    }).readWebhook(raw, headers);
    expect(event).toMatchObject({
      kind: 'subscription_term_change_scheduled',
      term: 'annual',
    });
  });

  it('maps a renewal to a payment, reading the account from the subscription', async () => {
    const raw = JSON.stringify({
      event_type: 'PAYMENT.SALE.COMPLETED',
      resource: {
        id: 'SALE-1',
        billing_agreement_id: 'I-ABC',
        amount: { total: '71.85', currency: 'USD' },
      },
    });
    const event = await port({
      'POST /v1/notifications/verify-webhook-signature': verified,
      'GET /v1/billing/subscriptions/I-ABC': {
        id: 'I-ABC',
        status: 'ACTIVE',
        plan_id: 'P-PRO-Q',
        custom_id: 'uid-1',
        billing_info: { next_billing_time: '2026-12-18T10:00:00Z' },
      },
    }).readWebhook(raw, headers);
    expect(event).toEqual({
      kind: 'subscription_payment_received',
      event_id: 'sale:SALE-1:completed',
      owner_id: 'uid-1',
      provider_subscription_id: 'I-ABC',
      plan: 'pro',
      term: 'quarterly',
      amount_cents: 7185,
      currency: 'USD',
      provider_reference: 'SALE-1',
      current_period_end: '2026-12-18T10:00:00Z',
    });
  });

  it('maps a failed renewal to past due with the retry date', async () => {
    const raw = JSON.stringify({
      event_type: 'BILLING.SUBSCRIPTION.PAYMENT.FAILED',
      resource: {
        id: 'I-ABC',
        plan_id: 'P-PRO-M',
        custom_id: 'uid-1',
        billing_info: {
          last_failed_payment: {
            time: '2026-10-01T00:00:00Z',
            next_payment_retry_time: '2026-10-06T00:00:00Z',
          },
        },
      },
    });
    const event = await port({
      'POST /v1/notifications/verify-webhook-signature': verified,
    }).readWebhook(raw, headers);
    expect(event).toMatchObject({
      kind: 'subscription_payment_failed',
      retry_at: '2026-10-06T00:00:00Z',
    });
  });

  it('resolves an order refund to the capture the purchase was recorded under', async () => {
    const raw = JSON.stringify({
      event_type: 'PAYMENT.CAPTURE.REFUNDED',
      resource: {
        id: 'REF-1',
        links: [
          {
            rel: 'up',
            href: 'https://api-m.paypal.com/v2/payments/captures/CAP-1',
          },
        ],
      },
    });
    const event = await port({
      'POST /v1/notifications/verify-webhook-signature': verified,
      'GET /v2/payments/captures/CAP-1': { id: 'CAP-1', custom_id: 'uid-1:5' },
    }).readWebhook(raw, headers);
    expect(event).toEqual({
      kind: 'payment_refunded',
      event_id: 'ref:REF-1:refunded',
      owner_id: 'uid-1',
      provider_reference: 'CAP-1',
    });
  });

  it('returns no event for a verified type it does not act on', async () => {
    // PayPal fires dozens of types — a renewal sale, a subscription created
    // before approval. Treating them as errors would turn PayPal's own noise
    // into a three-day retry storm against our endpoint.
    const raw = JSON.stringify({
      event_type: 'PAYMENT.SALE.COMPLETED',
      resource: { id: 'SALE-1' },
    });
    await expect(
      port({
        'POST /v1/notifications/verify-webhook-signature': verified,
      }).readWebhook(raw, headers),
    ).resolves.toBeNull();
  });

  it('raises, never drops, a notification naming an unknown plan', async () => {
    // A plan nobody mapped. Guessing the plan would be wrong, and dropping it
    // is how somebody pays and never gets Pro: it is raised, so it is reported
    // and redelivered once the configuration is fixed.
    const raw = JSON.stringify({
      event_type: 'BILLING.SUBSCRIPTION.ACTIVATED',
      resource: { id: 'I-X', plan_id: 'P-UNKNOWN', custom_id: 'uid-1' },
    });
    await expect(
      port({
        'POST /v1/notifications/verify-webhook-signature': verified,
      }).readWebhook(raw, headers),
    ).rejects.toMatchObject({ reason: 'unknown_plan' });
  });
});

describe('confirm', () => {
  it('captures an approved order and yields the same id the webhook would', async () => {
    const client = fakeClient({
      'GET /v2/checkout/orders/ORDER-1': { id: 'ORDER-1', status: 'APPROVED' },
      'POST /v2/checkout/orders/ORDER-1/capture': {
        id: 'ORDER-1',
        status: 'COMPLETED',
        purchase_units: [
          {
            custom_id: 'uid-1:50',
            payments: {
              captures: [
                {
                  id: 'CAP-1',
                  amount: { value: '2.00', currency_code: 'USD' },
                },
              ],
            },
          },
        ],
      },
    });

    const [event] = await createPayPalPayments(client, PLAN_IDS).confirm(
      'ORDER-1',
    );

    // The return path and the webhook path must produce the SAME event id, so
    // whichever lands second changes nothing.
    expect(event?.event_id).toBe('cap:CAP-1:completed');
    expect(event?.owner_id).toBe('uid-1');
  });

  it('yields nothing for a subscription that is not yet active', async () => {
    const client = fakeClient({
      'GET /v1/billing/subscriptions/I-ABC': {
        id: 'I-ABC',
        status: 'APPROVAL_PENDING',
        plan_id: 'P-PRO-Q',
        custom_id: 'uid-1',
      },
    });
    await expect(
      createPayPalPayments(client, PLAN_IDS).confirm('I-ABC'),
    ).resolves.toEqual([]);
  });

  it('yields the activation and the first payment under the ids their webhooks carry', async () => {
    const client = fakeClient({
      'GET /v1/billing/subscriptions/I-ABC': {
        id: 'I-ABC',
        status: 'ACTIVE',
        plan_id: 'P-PRO-Q',
        custom_id: 'uid-1',
        start_time: '2026-09-18T10:00:00Z',
      },
      'GET /v1/billing/subscriptions/I-ABC/transactions': {
        transactions: [
          {
            id: 'SALE-1',
            status: 'COMPLETED',
            amount_with_breakdown: {
              gross_amount: { value: '71.85', currency_code: 'USD' },
            },
          },
          { id: 'SALE-0', status: 'DECLINED' },
        ],
      },
    });
    const events = await createPayPalPayments(client, PLAN_IDS).confirm(
      'I-ABC',
    );
    expect(events.map((e) => e.event_id)).toEqual([
      'sub:I-ABC:active',
      'sale:SALE-1:completed',
    ]);
  });

  it('still confirms the activation when the payment list fails', async () => {
    const client = fakeClient({
      'GET /v1/billing/subscriptions/I-ABC': {
        id: 'I-ABC',
        status: 'ACTIVE',
        plan_id: 'P-PRO-Q',
        custom_id: 'uid-1',
      },
      'GET /v1/billing/subscriptions/I-ABC/transactions': new Error('boom'),
    });
    const events = await createPayPalPayments(client, PLAN_IDS).confirm(
      'I-ABC',
    );
    expect(events.map((e) => e.kind)).toEqual(['subscription_activated']);
  });
});

describe('a capture answered minimally', () => {
  it('still credits the account the order names', async () => {
    const units = (custom_id?: string) => [
      {
        ...(custom_id && { custom_id }),
        payments: {
          captures: [
            { id: 'CAP-1', amount: { value: '2.00', currency_code: 'USD' } },
          ],
        },
      },
    ];
    const client = fakeClient({
      'GET /v2/checkout/orders/ORDER-1': new Responses([
        { id: 'ORDER-1', status: 'APPROVED' },
        {
          id: 'ORDER-1',
          status: 'COMPLETED',
          purchase_units: units('uid-1:5'),
        },
      ]),
      // What PayPal returns when the full representation is not honoured.
      'POST /v2/checkout/orders/ORDER-1/capture': {
        id: 'ORDER-1',
        status: 'COMPLETED',
        purchase_units: units(),
      },
    });

    const [event] = await createPayPalPayments(client, PLAN_IDS).confirm(
      'ORDER-1',
    );

    expect(event).toMatchObject({ owner_id: 'uid-1', credits: 5 });
    const capture = client.calls.find((c) => c.path.endsWith('/capture'));
    expect(capture?.headers?.['Prefer']).toBe('return=representation');
  });
});

describe('changing the billing term', () => {
  const request = {
    provider_subscription_id: 'I-ABC',
    plan: 'pro' as const,
    term: 'quarterly' as const,
    return_url: 'https://app.test/billing/return?change=term',
    cancel_url: 'https://app.test/plans',
  };

  it('revises the existing subscription and hands back the approval page', async () => {
    const client = fakeClient({
      'GET /v1/billing/plans/P-PRO-Q': matchingProQuarterly,
      'POST /v1/billing/subscriptions/I-ABC/revise': {
        plan_id: 'P-PRO-Q',
        links: [{ rel: 'approve', href: 'https://paypal.test/revise' }],
      },
    });

    const change = await createPayPalPayments(client, PLAN_IDS).changeTerm(
      request,
    );

    expect(change.approval_url).toBe('https://paypal.test/revise');
    const revise = client.calls.find((c) => c.path.endsWith('/revise'));
    expect(revise?.body).toMatchObject({
      plan_id: 'P-PRO-Q',
      application_context: { return_url: request.return_url },
    });
    // Never a second subscription.
    expect(
      client.calls.some(
        (c) => c.method === 'POST' && c.path === '/v1/billing/subscriptions',
      ),
    ).toBe(false);
  });

  it('reports no approval page when the provider needed no consent', async () => {
    const client = fakeClient({
      'GET /v1/billing/plans/P-PRO-Q': matchingProQuarterly,
      'POST /v1/billing/subscriptions/I-ABC/revise': { plan_id: 'P-PRO-Q' },
    });
    expect(
      await createPayPalPayments(client, PLAN_IDS).changeTerm(request),
    ).toEqual({});
  });

  it('refuses before revising when the provider price drifted', async () => {
    const client = fakeClient({
      'GET /v1/billing/plans/P-PRO-Q': {
        billing_cycles: [
          {
            tenure_type: 'REGULAR',
            pricing_scheme: {
              fixed_price: { value: '99.00', currency_code: 'USD' },
            },
          },
        ],
      },
    });
    await expect(
      createPayPalPayments(client, PLAN_IDS).changeTerm(request),
    ).rejects.toBeInstanceOf(PriceMismatchError);
    expect(client.calls.some((c) => c.path.endsWith('/revise'))).toBe(false);
  });

  it('reads the term the provider now bills', async () => {
    const client = fakeClient({
      'GET /v1/billing/subscriptions/I-ABC': {
        id: 'I-ABC',
        status: 'ACTIVE',
        plan_id: 'P-PRO-M',
        custom_id: 'uid-1',
        update_time: '2026-09-18T10:00:00Z',
      },
    });
    const event = await createPayPalPayments(
      client,
      PLAN_IDS,
    ).confirmTermChange('I-ABC');
    expect(event).toMatchObject({
      kind: 'subscription_term_change_scheduled',
      owner_id: 'uid-1',
      term: 'monthly',
      provider_subscription_id: 'I-ABC',
    });
    // Keyed by plan and update, so switching back is a new event.
    expect(event?.event_id).toBe('sub:I-ABC:plan:P-PRO-M:2026-09-18T10:00:00Z');
  });

  it('yields nothing for a subscription that is not active', async () => {
    const client = fakeClient({
      'GET /v1/billing/subscriptions/I-ABC': {
        id: 'I-ABC',
        status: 'CANCELLED',
        plan_id: 'P-PRO-M',
        custom_id: 'uid-1',
      },
    });
    await expect(
      createPayPalPayments(client, PLAN_IDS).confirmTermChange('I-ABC'),
    ).resolves.toBeNull();
  });
});

describe('a declined funding source can be replaced', () => {
  const capture = 'POST /v2/checkout/orders/ORDER-1/capture';
  const approved = { id: 'ORDER-1', status: 'APPROVED' };
  const completed = {
    id: 'ORDER-1',
    status: 'COMPLETED',
    purchase_units: [
      {
        custom_id: 'uid-1:50',
        payments: {
          captures: [
            { id: 'CAP-1', amount: { value: '2.00', currency_code: 'USD' } },
          ],
        },
      },
    ],
  };

  it('reports a declined capture as a decline, not a fault', async () => {
    const client = fakeClient({
      'GET /v2/checkout/orders/ORDER-1': approved,
      [capture]: refusal('/capture', 'INSTRUMENT_DECLINED'),
    });
    await expect(
      createPayPalPayments(client, PLAN_IDS).confirm('ORDER-1'),
    ).rejects.toBeInstanceOf(PaymentDeclinedError);
  });

  it('sends each capture attempt its own request id', async () => {
    /*
     * The buyer re-approves the SAME order after a decline. A request id fixed
     * per order could have PayPal replay the declined answer to that retry.
     */
    const client = fakeClient({
      'GET /v2/checkout/orders/ORDER-1': approved,
      [capture]: new Responses([
        refusal('/capture', 'INSTRUMENT_DECLINED'),
        completed,
      ]),
    });
    const payments = createPayPalPayments(client, PLAN_IDS);

    await expect(payments.confirm('ORDER-1')).rejects.toBeInstanceOf(
      PaymentDeclinedError,
    );
    expect((await payments.confirm('ORDER-1'))[0]?.event_id).toBe(
      'cap:CAP-1:completed',
    );

    const ids = client.calls
      .filter((c) => `${c.method} ${c.path}` === capture)
      .map((c) => c.headers?.['PayPal-Request-Id']);
    expect(ids).toHaveLength(2);
    expect(ids[0]).not.toBe(ids[1]);
  });

  it('reports the winning capture when a concurrent confirm got there first', async () => {
    const client = fakeClient({
      'GET /v2/checkout/orders/ORDER-1': new Responses([approved, completed]),
      [capture]: refusal('/capture', 'ORDER_ALREADY_CAPTURED'),
    });
    const [event] = await createPayPalPayments(client, PLAN_IDS).confirm(
      'ORDER-1',
    );
    // The same id the winner produced, so applying it again changes nothing.
    expect(event?.event_id).toBe('cap:CAP-1:completed');
  });

  it('lets any other refusal surface as a fault', async () => {
    const client = fakeClient({
      'GET /v2/checkout/orders/ORDER-1': approved,
      [capture]: refusal('/capture', 'PAYER_CANNOT_PAY'),
    });
    await expect(
      createPayPalPayments(client, PLAN_IDS).confirm('ORDER-1'),
    ).rejects.toBeInstanceOf(PayPalError);
  });
});

describe('a payment the issuer disowned is not captured', () => {
  /*
   * 3-D Secure runs by default, but the default only obtains an answer — it
   * does not decide what to do with a bad one. An issuer saying "this is not
   * the cardholder" and us capturing anyway is the worst combination available:
   * the money moves and the chargeback is guaranteed.
   */
  function orderWith(authentication_status: string) {
    return {
      id: 'ORDER-1',
      status: 'APPROVED',
      payment_source: {
        card: {
          authentication_result: {
            three_d_secure: { enrollment_status: 'Y', authentication_status },
          },
        },
      },
      purchase_units: [{ custom_id: 'user-1:5' }],
    };
  }

  it.each([
    ['N', 'failed'],
    ['R', 'rejected'],
  ])('does not capture when authentication is %s (%s)', async (status) => {
    const calls: string[] = [];
    const payments = createPayPalPayments(
      {
        async request(method: string, path: string) {
          calls.push(`${method} ${path}`);
          return orderWith(status);
        },
        config: {} as never,
      } as never,
      {},
    );

    expect(await payments.confirm('ORDER-1')).toEqual([]);
    expect(calls.some((c) => c.includes('/capture'))).toBe(false);
  });

  /*
   * Liability NOT shifting is a business risk, not a fraud signal — the payment
   * is legitimate and refusing it would turn a chargeback exposure into a lost
   * sale on every exempted transaction.
   */
  it('still captures when authentication succeeded without a liability shift', async () => {
    const calls: string[] = [];
    const payments = createPayPalPayments(
      {
        async request(method: string, path: string) {
          calls.push(`${method} ${path}`);
          if (path.includes('/capture')) {
            return {
              id: 'ORDER-1',
              status: 'COMPLETED',
              purchase_units: [
                {
                  custom_id: 'user-1:5',
                  payments: {
                    captures: [{ id: 'CAP-1', amount: { value: '1.95' } }],
                  },
                },
              ],
            };
          }
          return {
            ...orderWith('Y'),
            payment_source: {
              card: {
                authentication_result: {
                  liability_shift: 'NO',
                  three_d_secure: {
                    enrollment_status: 'Y',
                    authentication_status: 'Y',
                  },
                },
              },
            },
          };
        },
        config: {} as never,
      } as never,
      {},
    );

    const [event] = await payments.confirm('ORDER-1');
    expect(event?.kind).toBe('credits_purchased');
    expect(calls.some((c) => c.includes('/capture'))).toBe(true);
  });

  /* No challenge at all is the ordinary case, not a failure. */
  it('captures when no challenge took place', async () => {
    const calls: string[] = [];
    const payments = createPayPalPayments(
      {
        async request(method: string, path: string) {
          calls.push(`${method} ${path}`);
          if (path.includes('/capture')) {
            return {
              id: 'ORDER-1',
              status: 'COMPLETED',
              purchase_units: [
                {
                  custom_id: 'user-1:5',
                  payments: {
                    captures: [{ id: 'CAP-1', amount: { value: '1.95' } }],
                  },
                },
              ],
            };
          }
          return { id: 'ORDER-1', status: 'APPROVED' };
        },
        config: {} as never,
      } as never,
      {},
    );

    expect((await payments.confirm('ORDER-1'))[0]?.kind).toBe(
      'credits_purchased',
    );
    expect(calls.some((c) => c.includes('/capture'))).toBe(true);
  });
});

describe('the provider is told who the buyer is paying', () => {
  /*
   * The provider hosts its own card form for buyers without an account. With no
   * brand name it renders a bare card form that never says who is being
   * charged — indistinguishable from a phishing page, and abandoned like one.
   */
  async function contextOf(
    item: Parameters<PaymentPort['createCheckout']>[0]['item'],
  ) {
    let sent: Record<string, unknown> | undefined;
    const payments = createPayPalPayments(
      {
        async request(_m: string, path: string, body: Record<string, unknown>) {
          if (path.includes('/plans/')) {
            return {
              billing_cycles: [
                {
                  tenure_type: 'REGULAR',
                  pricing_scheme: {
                    fixed_price: { value: '71.85', currency_code: 'USD' },
                  },
                },
              ],
            };
          }
          sent = body;
          return {
            id: 'X',
            links: [{ rel: 'approve', href: 'https://x.test' }],
          };
        },
        config: {} as never,
      } as never,
      { 'pro:quarterly': 'P-1' },
    );
    await payments.createCheckout({
      owner_id: 'user-1',
      item,
      return_url: 'https://app.test/return',
      cancel_url: 'https://app.test/cancel',
    });
    return sent?.['application_context'] as Record<string, unknown>;
  }

  it('names the merchant on a subscription', async () => {
    const context = await contextOf({
      kind: 'subscription',
      plan: 'pro',
      term: 'quarterly',
    });
    expect(context['brand_name']).toBe(BRAND_NAME);
    /* And asks the provider for subscribe wording, not "pay now". */
    expect(context['user_action']).toBe('SUBSCRIBE_NOW');
  });

  it('names the merchant on a one-time purchase', async () => {
    const context = await contextOf({ kind: 'credits', quantity: 10 });
    expect(context['brand_name']).toBeTruthy();
  });
});
