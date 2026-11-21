import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CheckoutRequest,
  PaymentEvent,
  PaymentPort,
  ReferralOverview,
  ReferralPreview,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryPaymentState,
  createInMemoryProfileStore,
  createInMemoryPurchaseStore,
  createInMemoryReferralStore,
  createInMemorySubscriptionStore,
  createInMemoryUsageCounters,
} from '../dev/memory.js';
import { makeApplyPaymentEvent } from '../payments/apply.js';
import { createMeter, makeUsageView } from '../metering/policy.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { FakeLlm } from '../testing/fake-llm.js';

/*
 * The referral program end to end (#160): through the real routes, the real
 * billing service, the webhook route and the real payment transaction, with
 * only the provider faked. A member makes a code, someone claims it, pays at a
 * discount, the member earns, and a refund takes it back.
 */

const routing = { writerModel: 'w', analystModel: 'a', extractorModel: 'e' };
const DAY = 24 * 60 * 60 * 1000;
const START = new Date('2026-11-01T12:00:00Z');

function build() {
  const subscriptionStore = createInMemorySubscriptionStore();
  const purchaseStore = createInMemoryPurchaseStore();
  const counters = createInMemoryUsageCounters();
  const referralStore = createInMemoryReferralStore();
  const profileStore = createInMemoryProfileStore();
  const state = createInMemoryPaymentState(
    subscriptionStore,
    purchaseStore,
    counters,
    undefined,
    referralStore.data,
  );

  const checkouts: CheckoutRequest[] = [];
  /** What the provider "notifies" next, through the real webhook route. */
  const notifications: PaymentEvent[] = [];
  const port: PaymentPort = {
    // Credits and monthly Pro can be discounted; nothing else is configured.
    offersReferralDiscount: (item) =>
      item.kind === 'credits' ||
      (item.plan === 'pro' && item.term === 'monthly'),
    async createCheckout(request) {
      checkouts.push(request);
      return { reference: 'ORDER-1', approval_url: 'https://paypal.test/go' };
    },
    confirm: async () => [],
    changeTerm: async () => ({}),
    confirmTermChange: async () => null,
    syncSubscription: async () => [],
    notificationGaps: async () => [],
    cancelSubscription: async () => null,
    readWebhook: async () => notifications.shift() ?? null,
  };

  const app = createApp(
    buildDeps({
      llm: new FakeLlm([]),
      runStore: createInMemoryRunStore(),
      routing,
      subscriptionStore,
      purchaseStore,
      referralStore,
      profileStore,
      payments: {
        port,
        apply: makeApplyPaymentEvent(state, 'paypal'),
        returnUrl: 'https://app.test/billing/return',
        cancelUrl: 'https://app.test/settings',
      },
      meter: createMeter(counters, subscriptionStore),
      usageView: makeUsageView(counters, subscriptionStore),
      owner: (c) => c.req.header('x-test-owner') ?? 'nobody',
      // Public reads fail closed without an address key; the test names one.
      publicLimitConfig: {
        addressKey: 'test-key',
        perHour: { public_read: 100, public_view: 100 },
      },
    }),
  );

  const as = (uid: string) => ({
    get: (path: string) =>
      app.request(path, { headers: { 'x-test-owner': uid } }),
    post: (path: string, body?: unknown) =>
      app.request(path, {
        method: 'POST',
        headers: { 'x-test-owner': uid, 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
  });

  /** The provider delivers `event` to the webhook (signature checks are the port's). */
  const notify = async (event: PaymentEvent) => {
    notifications.push(event);
    const res = await app.request('/payments/webhook', {
      method: 'POST',
      body: '{}',
    });
    expect(res.status).toBe(204);
  };

  const overview = async (uid: string) =>
    (await (await as(uid).get('/referral')).json()) as ReferralOverview;

  /** Signed out: what an invite link shows. */
  const preview = (code: string) => app.request(`/public/referral/${code}`);

  return { as, notify, overview, preview, checkouts, profileStore };
}

/** The referrer's code, made through the route. */
async function codeOf(api: ReturnType<typeof build>, uid: string) {
  const res = await api.as(uid).post('/referral/code');
  expect(res.status).toBe(201);
  return ((await res.json()) as { code: string }).code;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(START);
});
afterEach(() => vi.useRealTimers());

describe('the referral program', () => {
  it('discounts the first purchase, earns the referrer once, and reverses on refund', async () => {
    const api = build();
    await api.profileStore.upsert({
      uid: 'ana',
      first_name: 'Ana',
      last_name: 'López',
      email: 'ana@example.com',
      created_at: START.toISOString(),
    });
    await api.profileStore.upsert({
      uid: 'maria',
      first_name: 'Maria',
      last_name: 'garcia',
      email: 'maria@example.com',
      created_at: START.toISOString(),
    });

    const code = await codeOf(api, 'ana');
    // Asking again while it is live returns the same code.
    const again = await api.as('ana').post('/referral/code');
    expect(again.status).toBe(200);
    expect(((await again.json()) as { code: string }).code).toBe(code);

    // The link, opened signed out: whose code, and the full discount on what
    // can be charged at it — never her email or her account id.
    const shown = await api.preview(code);
    expect(shown.status).toBe(200);
    const invite = (await shown.json()) as ReferralPreview;
    expect(invite).toMatchObject({
      code,
      referrer: 'Ana L.',
      live: true,
      offers: [
        { key: 'pro:monthly', item: 'monthly', percent: 20 },
        { key: 'credits', item: 'credits', percent: 15 },
      ],
    });
    expect(JSON.stringify(invite)).not.toMatch(/ana@example\.com|"ana"/);
    expect((await api.preview('ZZZZZZZZ')).status).toBe(404);

    // Typed by hand: lower case, with the dash it is shown with.
    const typed = `${code.slice(0, 4)}-${code.slice(4)}`.toLowerCase();
    const claim = await api.as('maria').post('/referral/claim', {
      code: typed,
    });
    expect(claim.status).toBe(200);
    expect(await claim.json()).toMatchObject({
      invited: {
        tier: 'full',
        offers: [
          { key: 'pro:monthly', percent: 20 },
          { key: 'credits', percent: 15 },
        ],
      },
    });

    // The server decides the discount; the provider is asked for it.
    await api.as('maria').post('/billing/checkout', {
      item: { kind: 'credits', quantity: 25 },
    });
    expect(api.checkouts.at(-1)?.referral_discount).toBe('full');

    // 25 credits at 60¢ = $15.00, less 15% = $12.75 — delivered twice.
    const purchase: PaymentEvent = {
      kind: 'credits_purchased',
      event_id: 'cap:C-1:completed',
      owner_id: 'maria',
      credits: 25,
      amount_cents: 1275,
      provider_reference: 'C-1',
    };
    await api.notify(purchase);
    await api.notify(purchase);

    let ana = await api.overview('ana');
    expect(ana.code).toMatchObject({ code, uses: 1 });
    expect(ana.summary.people).toEqual({
      total: 1,
      paying: 0,
      free: 0,
      ended: 1,
    });
    // 25% of what was paid, once — and never her email.
    expect(ana.summary.earnings).toMatchObject({
      pending_cents: 319,
      payable_cents: 0,
      earned_cents: 319,
      estimated_cents: 319,
    });
    expect(ana.summary.rows).toEqual([
      {
        name: 'Maria G.',
        joined_at: START.toISOString(),
        status: 'ended',
        earned_cents: 319,
      },
    ]);
    expect(JSON.stringify(ana)).not.toContain('maria@example.com');

    // Her second purchase is at the full price.
    await api.as('maria').post('/billing/checkout', {
      item: { kind: 'credits', quantity: 25 },
    });
    expect(api.checkouts.at(-1)?.referral_discount).toBeUndefined();

    // After the 30-day hold it is payable.
    vi.setSystemTime(new Date(START.getTime() + 31 * DAY));
    ana = await api.overview('ana');
    expect(ana.summary.earnings.payable_cents).toBe(319);

    // Refunded: earns nothing.
    await api.notify({
      kind: 'payment_refunded',
      event_id: 'ref:R-1:refunded',
      owner_id: 'maria',
      provider_reference: 'C-1',
    });
    ana = await api.overview('ana');
    expect(ana.summary.earnings).toMatchObject({
      pending_cents: 0,
      payable_cents: 0,
      earned_cents: 0,
    });
    expect(ana.summary.rows[0]?.earned_cents).toBe(0);
  });

  it('estimates the renewals still due, and stops expecting them on cancellation', async () => {
    const api = build();
    const code = await codeOf(api, 'ana');
    expect((await api.as('leo').post('/referral/claim', { code })).status).toBe(
      200,
    );
    // A second person who never pays.
    expect((await api.as('kim').post('/referral/claim', { code })).status).toBe(
      200,
    );

    await api.as('leo').post('/billing/checkout', {
      item: { kind: 'subscription', plan: 'pro', term: 'monthly' },
    });
    expect(api.checkouts.at(-1)?.referral_discount).toBe('full');

    const nextMonth = new Date('2026-12-01T12:00:00Z').toISOString();
    await api.notify({
      kind: 'subscription_activated',
      event_id: 'sub:I-9:active',
      owner_id: 'leo',
      plan: 'pro',
      term: 'monthly',
      provider_subscription_id: 'I-9',
      current_period_end: nextMonth,
    });
    // $29.95 less 20% = $23.96 on the first cycle.
    await api.notify({
      kind: 'subscription_payment_received',
      event_id: 'sale:S-9:completed',
      owner_id: 'leo',
      provider_subscription_id: 'I-9',
      plan: 'pro',
      term: 'monthly',
      amount_cents: 2396,
      currency: 'USD',
      provider_reference: 'S-9',
      current_period_end: nextMonth,
    });

    let ana = await api.overview('ana');
    expect(ana.code?.uses).toBe(2);
    expect(ana.summary.people).toMatchObject({ total: 2, paying: 1, free: 1 });
    // 30% of $23.96 earned; 11 more monthly renewals at 30% of $29.95 expected.
    expect(ana.summary.earnings).toMatchObject({
      earned_cents: 719,
      expected_cents: 11 * 899,
      estimated_cents: 719 + 11 * 899,
    });

    await api.notify({
      kind: 'subscription_cancelled',
      event_id: 'sub:I-9:cancelled',
      owner_id: 'leo',
      provider_subscription_id: 'I-9',
      effective_at: nextMonth,
    });
    ana = await api.overview('ana');
    expect(ana.summary.people).toMatchObject({ paying: 0, ended: 1 });
    expect(ana.summary.earnings).toMatchObject({
      earned_cents: 719,
      expected_cents: 0,
    });
  });

  it('halves the discount after 30 days, ends it after 60, and refuses codes that cannot be claimed', async () => {
    const api = build();
    const code = await codeOf(api, 'ana');
    const claim = (uid: string, value: string) =>
      api.as(uid).post('/referral/claim', { code: value });

    expect((await claim('ana', code)).status).toBe(409); // her own
    expect((await claim('leo', 'abc')).status).toBe(400);
    expect((await claim('leo', 'ZZZZZZZZ')).status).toBe(404);

    // Codes are for an account with no subscription running.
    await api.notify({
      kind: 'subscription_activated',
      event_id: 'sub:I-7:active',
      owner_id: 'paid',
      plan: 'pro',
      term: 'monthly',
      provider_subscription_id: 'I-7',
      current_period_end: new Date(START.getTime() + 30 * DAY).toISOString(),
    });
    expect(await (await claim('paid', code)).json()).toEqual({
      error: 'has_subscription',
    });
    // Cancelled with paid time left is still running: still refused.
    await api.notify({
      kind: 'subscription_cancelled',
      event_id: 'sub:I-7:cancelled',
      owner_id: 'paid',
      provider_subscription_id: 'I-7',
      effective_at: new Date(START.getTime() + 30 * DAY).toISOString(),
    });
    expect((await claim('paid', code)).status).toBe(409);
    // Once it has ended there is none, and the code can be used.
    await api.notify({
      kind: 'subscription_ended',
      event_id: 'sub:I-7:ended',
      owner_id: 'paid',
      provider_subscription_id: 'I-7',
    });
    expect((await claim('paid', code)).status).toBe(200);

    expect((await claim('leo', code)).status).toBe(200);
    const other = await codeOf(api, 'kim');
    // The referrer cannot change.
    expect(await (await claim('leo', other)).json()).toEqual({
      error: 'already_referred',
    });

    const checkout = async () => {
      await api.as('leo').post('/billing/checkout', {
        item: { kind: 'credits', quantity: 25 },
      });
      return api.checkouts.at(-1)?.referral_discount;
    };
    expect(await checkout()).toBe('full');
    // From day 31 the discount is half; the overview says so and until when.
    vi.setSystemTime(new Date(START.getTime() + 31 * DAY));
    expect(await checkout()).toBe('half');
    expect((await api.overview('leo')).invited).toMatchObject({
      tier: 'half',
      offers: [
        { key: 'pro:monthly', percent: 10 },
        { key: 'credits', percent: 7.5 },
      ],
    });

    // 60 days on, no discount; the code is refused and a new one is made.
    vi.setSystemTime(new Date(START.getTime() + 61 * DAY));
    expect(await checkout()).toBeUndefined();
    expect((await api.overview('leo')).invited).toBeNull();
    expect(
      ((await (await api.preview(code)).json()) as ReferralPreview).live,
    ).toBe(false);
    expect((await claim('sam', code)).status).toBe(410);
    expect((await api.overview('ana')).code).toBeNull();
    const renewed = await codeOf(api, 'ana');
    expect(renewed).not.toBe(code);
    expect((await claim('sam', renewed)).status).toBe(200);
  });
});
