import { describe, expect, it } from 'vitest';
import {
  PriceMismatchError,
  WebhookVerificationError,
  type Checkout,
  type CheckoutRequest,
  type PaymentEvent,
  type PaymentPort,
  type UsageView,
} from '@cvgs/core';
import { createApp } from '../app.js';
import { buildDeps, type PaymentStack } from '../composition.js';
import {
  createInMemoryPaymentState,
  createInMemoryPurchaseStore,
  createInMemorySubscriptionStore,
  createInMemoryUsageCounters,
} from '../dev/memory.js';
import { makeApplyPaymentEvent } from '../payments/apply.js';
import { createMeter, makeUsageView } from '../metering/policy.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { FakeLlm } from '../testing/fake-llm.js';

const routing = { writerModel: 'w', analystModel: 'a', extractorModel: 'e' };
const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

const activation: PaymentEvent = {
  kind: 'subscription_activated',
  event_id: 'sub:I-1:active',
  owner_id: 'user-1',
  plan: 'pro',
  provider_subscription_id: 'I-1',
};

function build(
  port: Partial<PaymentPort> = {},
  options: { payments?: boolean } = {},
) {
  const subscriptionStore = createInMemorySubscriptionStore();
  const purchaseStore = createInMemoryPurchaseStore();
  const counters = createInMemoryUsageCounters();
  const state = createInMemoryPaymentState(
    subscriptionStore,
    purchaseStore,
    counters,
  );

  const fullPort: PaymentPort = {
    async createCheckout(): Promise<Checkout> {
      throw new Error('not stubbed');
    },
    async confirm() {
      return null;
    },
    async cancelSubscription() {
      /* no-op */
    },
    async readWebhook() {
      return null;
    },
    ...port,
  };

  const payments: PaymentStack | undefined =
    options.payments === false
      ? undefined
      : {
          port: fullPort,
          apply: makeApplyPaymentEvent(state, 'paypal'),
          returnUrl: 'https://app.test/billing/return',
          cancelUrl: 'https://app.test/settings',
        };

  const app = createApp(
    buildDeps({
      llm: new FakeLlm([]),
      runStore: createInMemoryRunStore(),
      routing,
      subscriptionStore,
      purchaseStore,
      payments,
      meter: createMeter(counters, subscriptionStore),
      usageView: makeUsageView(counters, subscriptionStore),
      owner: () => 'user-1',
    }),
  );
  return { app, subscriptionStore, purchaseStore, counters };
}

const post = (
  app: ReturnType<typeof build>['app'],
  path: string,
  body?: unknown,
) =>
  app.request(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });

describe('POST /billing/checkout', () => {
  it('returns the provider approval URL', async () => {
    // An array rather than a nullable `let`: TypeScript cannot see the closure
    // assignment, so a narrowed `let` ends up typed `never` at the assertion.
    const seen: CheckoutRequest[] = [];
    const { app } = build({
      async createCheckout(request) {
        seen.push(request);
        return { reference: 'I-1', approval_url: 'https://paypal.test/go' };
      },
    });

    const res = await post(app, '/billing/checkout', {
      item: { kind: 'subscription', plan: 'pro', term: 'quarterly' },
    });

    expect(res.status).toBe(200);
    expect(await jsonOf<Checkout>(res)).toEqual({
      reference: 'I-1',
      approval_url: 'https://paypal.test/go',
    });
    expect(seen).toHaveLength(1);
    expect(seen[0].owner_id).toBe('user-1');
  });

  /*
   * The browser needs `reference` to complete the payment in the checkout page;
   * `approval_url` is the provider-site fallback. The test above asserts the
   * whole body, but its name claims only the URL — this one states the other
   * half, so narrowing the response to just a URL fails a test that says why.
   */
  it('hands the browser both completion routes', async () => {
    const { app } = build({
      async createCheckout() {
        return { reference: 'I-1', approval_url: 'https://paypal.test/go' };
      },
    });

    const res = await post(app, '/billing/checkout', {
      item: { kind: 'credits', quantity: 25 },
    });

    const body = await jsonOf<Checkout>(res);
    expect(body.reference).toBe('I-1');
    expect(body.approval_url).toBe('https://paypal.test/go');
  });

  it('refuses the free plan', async () => {
    // Free is the absence of a subscription; the provider is never asked to
    // model a $0 one.
    const { app } = build();
    const res = await post(app, '/billing/checkout', {
      item: { kind: 'subscription', plan: 'free', term: 'monthly' },
    });
    expect(res.status).toBe(400);
    expect((await jsonOf<{ error: string }>(res)).error).toBe(
      'not_purchasable',
    );
  });

  it('refuses a plan retired from sale', async () => {
    /*
     * Starter is still enforced for the accounts holding it and still renews at
     * the provider. What it may no longer do is be bought by somebody new.
     */
    const { app } = build();
    const res = await post(app, '/billing/checkout', {
      item: { kind: 'subscription', plan: 'starter', term: 'monthly' },
    });
    expect(res.status).toBe(400);
    expect((await jsonOf<{ error: string }>(res)).error).toBe(
      'not_purchasable',
    );
  });

  it('refuses a term the plan does not offer', async () => {
    const { app } = build();
    const res = await post(app, '/billing/checkout', {
      item: { kind: 'subscription', plan: 'pro', term: 'weekly' },
    });
    expect(res.status).toBe(400);
  });

  it('refuses a credit quantity outside the catalog range', async () => {
    // Refused, never clamped: charging for a quantity the buyer did not name is
    // the one thing this route must not do.
    const { app } = build();
    for (const quantity of [1, 9, 100000, 12.5]) {
      const res = await post(app, '/billing/checkout', {
        item: { kind: 'credits', quantity },
      });
      expect(res.status).toBe(400);
    }
  });

  it('never accepts a total from the client', async () => {
    /*
     * The request schema is strict, so an amount alongside the quantity is a
     * 400 rather than a silently ignored field — a total in a request body is a
     * discount waiting to be typed by hand.
     */
    const { app } = build();
    const res = await post(app, '/billing/checkout', {
      item: { kind: 'credits', quantity: 50, amount_cents: 1 },
    });
    expect(res.status).toBe(400);
  });

  it('rejects an unknown plan rather than guessing', async () => {
    const { app } = build();
    const res = await post(app, '/billing/checkout', {
      item: { kind: 'subscription', plan: 'enterprise', term: 'monthly' },
    });
    expect(res.status).toBe(400);
  });

  it('answers a price mismatch with both figures and creates no checkout', async () => {
    const { app } = build({
      async createCheckout() {
        throw new PriceMismatchError(5000, 4900, 'USD');
      },
    });
    const res = await post(app, '/billing/checkout', {
      item: { kind: 'subscription', plan: 'pro', term: 'quarterly' },
    });

    expect(res.status).toBe(503);
    const body = await jsonOf<Record<string, unknown>>(res);
    expect(body).toMatchObject({
      error: 'price_mismatch',
      catalog_cents: 5000,
      provider_cents: 4900,
    });
  });

  it('reports unavailable when payment is not configured', async () => {
    // The rest of the API must keep working — this is a state, not a fault.
    const { app } = build({}, { payments: false });
    const res = await post(app, '/billing/checkout', {
      item: { kind: 'credits', quantity: 50 },
    });
    expect(res.status).toBe(503);
    expect((await app.request('/health')).status).toBe(200);
  });
});

describe('POST /billing/confirm', () => {
  it('applies the outcome and returns the fresh usage view', async () => {
    const { app } = build({
      async confirm() {
        return activation;
      },
    });

    const res = await post(app, '/billing/confirm', { reference: 'I-1' });
    expect(res.status).toBe(200);

    const body = await jsonOf<{ applied: boolean; usage: UsageView }>(res);
    expect(body.applied).toBe(true);
    expect(body.usage.plan).toBe('pro');
  });

  it('refuses a reference that resolves to another account', async () => {
    // The reference comes from the browser. Without this check, knowing someone
    // else's reference would apply their purchase to your account.
    const { app } = build({
      async confirm() {
        return { ...activation, owner_id: 'someone-else' };
      },
    });
    const res = await post(app, '/billing/confirm', { reference: 'I-1' });
    expect(res.status).toBe(404);
  });

  it('reports nothing applied for an abandoned checkout', async () => {
    const { app } = build({
      async confirm() {
        return null;
      },
    });
    const res = await post(app, '/billing/confirm', { reference: 'ORDER-X' });
    expect(res.status).toBe(200);
    expect((await jsonOf<{ applied: boolean }>(res)).applied).toBe(false);
  });
});

/*
 * The browser is not the authority on payment.
 *
 * A completion reported by a page — or forged by anyone who can POST — must
 * move nothing. Entitlement changes only when the PROVIDER, asked by the
 * server, says the checkout is real.
 */
describe('a completion no provider event backs grants nothing', () => {
  it('changes no plan, balance, subscription or purchase', async () => {
    const { app, subscriptionStore, purchaseStore } = build({
      // The provider does not recognize this as an approved checkout.
      async confirm() {
        return null;
      },
    });

    const res = await post(app, '/billing/confirm', {
      reference: 'REF-THE-BROWSER-MADE-UP',
    });

    expect(res.status).toBe(200);
    const body = await jsonOf<{ applied: boolean; usage: UsageView }>(res);
    expect(body.applied).toBe(false);

    // Nothing moved anywhere.
    expect(body.usage.plan).toBe('free');
    expect(body.usage.credits).toBe(0);
    expect(await subscriptionStore.get('user-1')).toBeNull();
    expect(await purchaseStore.listByOwner('user-1')).toHaveLength(0);
  });
});

describe('POST /billing/cancel', () => {
  it('cancels at the provider and marks the record pending', async () => {
    let cancelled: string | null = null;
    const { app, subscriptionStore } = build({
      async confirm() {
        return activation;
      },
      async cancelSubscription(id) {
        cancelled = id;
      },
    });
    await post(app, '/billing/confirm', { reference: 'I-1' });

    const res = await post(app, '/billing/cancel');
    expect(res.status).toBe(200);
    expect(cancelled).toBe('I-1');

    const record = await subscriptionStore.get('user-1');
    expect(record?.cancel_at_period_end).toBe(true);
    // The plan holds until the period ends.
    expect((await jsonOf<{ usage: UsageView }>(res)).usage.plan).toBe('pro');
  });

  it('404s with no active subscription', async () => {
    const { app } = build();
    expect((await post(app, '/billing/cancel')).status).toBe(404);
  });
});

describe('POST /payments/webhook', () => {
  const raw = JSON.stringify({ event_type: 'X', resource: {} });

  it('accepts a verified notification with no session', async () => {
    const { app, subscriptionStore } = build({
      async readWebhook() {
        return activation;
      },
    });

    // No Authorization header — PayPal has no session, and a signature over the
    // raw body is what authorizes this route instead.
    const res = await app.request('/payments/webhook', {
      method: 'POST',
      body: raw,
      headers: { 'content-type': 'application/json' },
    });

    expect(res.status).toBe(204);
    expect((await subscriptionStore.get('user-1'))?.plan).toBe('pro');
  });

  it('refuses an unverified notification with a bare 401', async () => {
    const { app } = build({
      async readWebhook() {
        throw new WebhookVerificationError();
      },
    });
    const res = await app.request('/payments/webhook', {
      method: 'POST',
      body: raw,
    });

    expect(res.status).toBe(401);
    expect(await res.text()).toBe('');
  });

  it('acknowledges a verified type it does not act on', async () => {
    // Non-2xx here would earn 25 redeliveries over 3 days for an event that
    // means nothing to us.
    const { app } = build({
      async readWebhook() {
        return null;
      },
    });
    const res = await app.request('/payments/webhook', {
      method: 'POST',
      body: raw,
    });
    expect(res.status).toBe(204);
  });

  it('hands the verifier the raw body, unparsed', async () => {
    let seen: string | null = null;
    const { app } = build({
      async readWebhook(body) {
        seen = body;
        return null;
      },
    });
    const odd = '{  "event_type":"X",\n "resource":{} }';
    await app.request('/payments/webhook', { method: 'POST', body: odd });
    // Byte-for-byte: the signature is over what PayPal sent.
    expect(seen).toBe(odd);
  });

  it('applies a redelivered notification once', async () => {
    const { app, purchaseStore } = build({
      async readWebhook() {
        return activation;
      },
    });
    for (let i = 0; i < 3; i++) {
      const res = await app.request('/payments/webhook', {
        method: 'POST',
        body: raw,
      });
      expect(res.status).toBe(204);
    }
    expect(await purchaseStore.listByOwner('user-1')).toHaveLength(1);
  });
});

describe('GET /billing/purchases', () => {
  it('lists the caller purchases without provider references', async () => {
    const { app } = build({
      async confirm() {
        return activation;
      },
    });
    await post(app, '/billing/confirm', { reference: 'I-1' });

    const res = await app.request('/billing/purchases');
    const body = await jsonOf<{ purchases: unknown[] }>(res);
    expect(body.purchases).toHaveLength(1);
    expect(JSON.stringify(body)).not.toContain('I-1');
  });
});
