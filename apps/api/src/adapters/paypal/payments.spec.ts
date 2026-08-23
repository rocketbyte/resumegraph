import { describe, expect, it } from 'vitest';
import {
  PriceMismatchError,
  WebhookVerificationError,
  type PaymentPort,
} from '@cvgs/core';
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
    async request<T>(method: string, path: string, body?: unknown): Promise<T> {
      calls.push({ method, path, body });
      const key = `${method} ${path}`;
      if (!(key in routes)) throw new Error(`unstubbed: ${key}`);
      const value = routes[key];
      if (value instanceof Error) throw value;
      return value as T;
    },
  };
}

/** A plan priced to match the catalog's Starter ($20 USD). */
/** Pro quarterly bills $68.85 for the quarter — the TERM's amount, not a rate. */
const matchingProQuarterly = {
  billing_cycles: [
    {
      tenure_type: 'REGULAR',
      pricing_scheme: { fixed_price: { value: '68.85', currency_code: 'USD' } },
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
        links: [{ rel: 'approve', href: 'https://paypal.test/approve' }],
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
              fixed_price: { value: '68.85', currency_code: 'EUR' },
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
              fixed_price: { value: '251.40', currency_code: 'USD' },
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
        links: [{ rel: 'payer-action', href: 'https://paypal.test/pay' }],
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

    expect(checkout.reference).toBe('ORDER-1');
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
    // 50 x $0.39, computed from the catalog — never sent by the client.
    expect(unit.amount.value).toBe('19.50');
  });
});

/*
 * The dual-route guarantee. Both fields are required together: `reference` is
 * what the in-page SDK completes against, `approval_url` is the provider-site
 * fallback. An adapter that returned only the URL would break in-page checkout
 * without failing any other test here, which is why this is asserted directly.
 */
describe('checkout offers both completion routes', () => {
  it('returns a reference and an approval url for a subscription', async () => {
    const client = fakeClient({
      'GET /v1/billing/plans/P-PRO-Q': matchingProQuarterly,
      'POST /v1/billing/subscriptions': {
        id: 'I-ABC',
        links: [{ rel: 'approve', href: 'https://paypal.test/approve' }],
      },
    });
    const port = createPayPalPayments(client, PLAN_IDS);

    const checkout = await port.createCheckout({
      owner_id: 'uid-1',
      item: { kind: 'subscription', plan: 'pro', term: 'quarterly' },
      return_url: 'https://app.test/billing/return',
      cancel_url: 'https://app.test/settings',
    });

    expect(checkout.reference).toBeTruthy();
    expect(checkout.approval_url).toBeTruthy();
  });

  it('returns a reference and an approval url for credits', async () => {
    const client = fakeClient({
      'POST /v2/checkout/orders': {
        id: 'ORDER-1',
        links: [{ rel: 'payer-action', href: 'https://paypal.test/pay' }],
      },
    });
    const port = createPayPalPayments(client, PLAN_IDS);

    const checkout = await port.createCheckout({
      owner_id: 'uid-1',
      item: { kind: 'credits', quantity: 25 },
      return_url: 'https://app.test/billing/return',
      cancel_url: 'https://app.test/settings',
    });

    expect(checkout.reference).toBeTruthy();
    expect(checkout.approval_url).toBeTruthy();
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
    // Suspended means PayPal gave up collecting; there is no third state worth
    // modelling, so it ends the entitlement like expiry does.
    expect(
      (await p.readWebhook(build('BILLING.SUBSCRIPTION.SUSPENDED'), headers))
        ?.kind,
    ).toBe('subscription_ended');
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

  it('returns no event when the notification names an unknown plan', async () => {
    // A plan someone created in the dashboard and never mapped. Silently
    // upgrading the account to a guess would be worse than doing nothing.
    const raw = JSON.stringify({
      event_type: 'BILLING.SUBSCRIPTION.ACTIVATED',
      resource: { id: 'I-X', plan_id: 'P-UNKNOWN', custom_id: 'uid-1' },
    });
    await expect(
      port({
        'POST /v1/notifications/verify-webhook-signature': verified,
      }).readWebhook(raw, headers),
    ).resolves.toBeNull();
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

    const event = await createPayPalPayments(client, PLAN_IDS).confirm(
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
    ).resolves.toBeNull();
  });

  it('yields the activation id an approved subscription would also webhook', async () => {
    const client = fakeClient({
      'GET /v1/billing/subscriptions/I-ABC': {
        id: 'I-ABC',
        status: 'ACTIVE',
        plan_id: 'P-PRO-Q',
        custom_id: 'uid-1',
      },
    });
    const event = await createPayPalPayments(client, PLAN_IDS).confirm('I-ABC');
    expect(event?.event_id).toBe('sub:I-ABC:active');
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

    expect(await payments.confirm('ORDER-1')).toBeNull();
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

    const event = await payments.confirm('ORDER-1');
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

    expect((await payments.confirm('ORDER-1'))?.kind).toBe('credits_purchased');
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
                    fixed_price: { value: '68.85', currency_code: 'USD' },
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
    expect(context['brand_name']).toBeTruthy();
    /* And asks the provider for subscribe wording, not "pay now". */
    expect(context['user_action']).toBe('SUBSCRIBE_NOW');
  });

  it('names the merchant on a one-time purchase', async () => {
    const context = await contextOf({ kind: 'credits', quantity: 10 });
    expect(context['brand_name']).toBeTruthy();
  });
});
