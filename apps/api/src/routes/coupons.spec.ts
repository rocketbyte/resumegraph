import { describe, expect, it } from 'vitest';
import type { UsageView } from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryCouponStore,
  createInMemorySubscriptionStore,
  createInMemoryUsageCounters,
} from '../dev/memory.js';
import { createMeter, makeUsageView } from '../metering/policy.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { FakeLlm } from '../testing/fake-llm.js';

const CODE = 'K7QM4XRDA2B3';

async function build() {
  const subscriptionStore = createInMemorySubscriptionStore();
  const counters = createInMemoryUsageCounters();
  const couponStore = createInMemoryCouponStore(subscriptionStore);
  await couponStore.create(CODE, { created_at: '2026-11-01T00:00:00Z' });

  const app = createApp(
    buildDeps({
      llm: new FakeLlm([]),
      runStore: createInMemoryRunStore(),
      routing: { writerModel: 'w', analystModel: 'a', extractorModel: 'e' },
      subscriptionStore,
      couponStore,
      meter: createMeter(counters, subscriptionStore),
      usageView: makeUsageView(counters, subscriptionStore),
      owner: (c) => c.req.header('x-test-owner') ?? 'nobody',
    }),
  );

  const redeem = (uid: string, code: string) =>
    app.request('/coupons/redeem', {
      method: 'POST',
      headers: { 'x-test-owner': uid, 'content-type': 'application/json' },
      body: JSON.stringify({ code }),
    });
  const usage = async (uid: string) =>
    (await (
      await app.request('/usage', { headers: { 'x-test-owner': uid } })
    ).json()) as UsageView;

  return { redeem, usage, subscriptionStore };
}

describe('coupons', () => {
  it('gives one account Pro for free, forever, and refuses the code to anyone else', async () => {
    const api = await build();

    expect((await api.redeem('ana', 'k7qm-4xrd-a2b3')).status).toBe(200);
    const view = await api.usage('ana');
    expect(view.plan).toBe('pro');
    expect(view.subscription).toMatchObject({
      status: 'active',
      complimentary: true,
    });
    expect(view.subscription?.current_period_end).toBeUndefined();

    // A double submit by the same account is not a second use.
    expect((await api.redeem('ana', CODE)).status).toBe(200);

    const other = await api.redeem('ben', CODE);
    expect(other.status).toBe(409);
    expect(await other.json()).toEqual({ error: 'coupon_used' });
    expect((await api.usage('ben')).plan).toBe('free');

    expect(await (await api.redeem('ben', 'ZZZZ-ZZZZ-ZZZZ')).json()).toEqual({
      error: 'unknown_coupon',
    });
  });

  it('refuses an account that is paying, so its provider stops billing nothing', async () => {
    const api = await build();
    await api.subscriptionStore.upsert({
      uid: 'cleo',
      plan: 'pro',
      term: 'monthly',
      provider: 'paypal',
      provider_subscription_id: 'I-123',
      status: 'active',
      current_period_end: '2099-01-01T00:00:00Z',
      cancel_at_period_end: false,
      updated_at: '2026-11-01T00:00:00Z',
    });

    const res = await api.redeem('cleo', CODE);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'has_subscription' });
    expect((await api.subscriptionStore.get('cleo'))?.provider).toBe('paypal');

    // The coupon is still unused.
    expect((await api.redeem('dana', CODE)).status).toBe(200);
  });
});
