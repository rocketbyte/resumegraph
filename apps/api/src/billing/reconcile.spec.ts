import { describe, expect, it } from 'vitest';
import type {
  PaymentEvent,
  PaymentPort,
  Subscription,
} from '@resumegraph/core';
import {
  createInMemoryPaymentState,
  createInMemoryPurchaseStore,
  createInMemorySubscriptionStore,
  createInMemoryUsageCounters,
} from '../dev/memory.js';
import { makeApplyPaymentEvent } from '../payments/apply.js';
import { createReconciler } from './reconcile.js';

const stale: Subscription = {
  uid: 'u1',
  plan: 'pro',
  term: 'monthly',
  provider: 'paypal',
  provider_subscription_id: 'I-1',
  status: 'active',
  current_period_end: '2026-08-01T00:00:00Z',
  cancel_at_period_end: false,
  updated_at: '2026-07-01T00:00:00Z',
};

function setup(snapshot: PaymentEvent | null) {
  const subscriptions = createInMemorySubscriptionStore();
  const state = createInMemoryPaymentState(
    subscriptions,
    createInMemoryPurchaseStore(),
    createInMemoryUsageCounters(),
  );
  let calls = 0;
  let clock = 0;
  const port = {
    async syncSubscription() {
      calls++;
      return snapshot;
    },
  } as unknown as PaymentPort;
  const reconcile = createReconciler(
    port,
    makeApplyPaymentEvent(state, 'paypal'),
    subscriptions,
    () => clock,
  );
  return {
    subscriptions,
    reconcile,
    calls: () => calls,
    advance: (ms: number) => (clock += ms),
  };
}

describe('reconciling a stale subscription', () => {
  it('applies the provider snapshot, so a missed renewal advances the period', async () => {
    const s = setup({
      kind: 'subscription_synced',
      event_id: 'sub:I-1:sync:active:2026-09-01T00:00:00Z',
      owner_id: 'u1',
      provider_subscription_id: 'I-1',
      status: 'active',
      current_period_end: '2026-09-01T00:00:00Z',
    });
    await s.subscriptions.upsert(stale);

    const fresh = await s.reconcile(stale);
    expect(fresh?.current_period_end).toBe('2026-09-01T00:00:00Z');
  });

  it('asks the provider at most once per interval', async () => {
    const s = setup(null);
    await s.subscriptions.upsert(stale);

    await s.reconcile(stale);
    await s.reconcile(stale);
    expect(s.calls()).toBe(1);

    s.advance(11 * 60_000);
    await s.reconcile(stale);
    expect(s.calls()).toBe(2);
  });
});
