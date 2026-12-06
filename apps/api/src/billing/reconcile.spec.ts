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
import { createReconciler, makeReconcileSweep } from './reconcile.js';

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

function setup(snapshot: PaymentEvent[] | null, gaps: string[] = []) {
  const subscriptions = createInMemorySubscriptionStore();
  const purchases = createInMemoryPurchaseStore();
  const state = createInMemoryPaymentState(
    subscriptions,
    purchases,
    createInMemoryUsageCounters(),
  );
  let calls = 0;
  let clock = 0;
  const port = {
    async syncSubscription() {
      calls++;
      return snapshot;
    },
    async notificationGaps() {
      return gaps;
    },
  } as unknown as PaymentPort;
  const apply = makeApplyPaymentEvent(state, 'paypal');
  const reconcile = createReconciler(port, apply, subscriptions, () => clock);
  const reported: { process: string; step?: string }[] = [];
  const sweep = makeReconcileSweep({
    port,
    apply,
    subscriptions,
    reportFailure: async (_error, context) => {
      reported.push(context);
      return undefined;
    },
    resolveFailure: async () => undefined,
  });
  return {
    subscriptions,
    purchases,
    reconcile,
    sweep,
    reported,
    calls: () => calls,
    advance: (ms: number) => (clock += ms),
  };
}

describe('reconciling a stale subscription', () => {
  it('applies the provider snapshot, so a missed renewal advances the period', async () => {
    const s = setup([
      {
        kind: 'subscription_synced',
        event_id: 'sub:I-1:sync:active:2026-09-01T00:00:00Z',
        owner_id: 'u1',
        provider_subscription_id: 'I-1',
        status: 'active',
        current_period_end: '2026-09-01T00:00:00Z',
      },
    ]);
    await s.subscriptions.upsert(stale);

    const fresh = await s.reconcile(stale);
    expect(fresh?.current_period_end).toBe('2026-09-01T00:00:00Z');
  });

  it('asks the provider at most once per interval', async () => {
    const s = setup([]);
    await s.subscriptions.upsert(stale);

    await s.reconcile(stale);
    await s.reconcile(stale);
    expect(s.calls()).toBe(1);

    s.advance(11 * 60_000);
    await s.reconcile(stale);
    expect(s.calls()).toBe(2);
  });
});

describe('the reconcile sweep', () => {
  it('records a renewal whose notification never arrived, once, and reports a webhook gap', async () => {
    const renewal: PaymentEvent = {
      kind: 'subscription_payment_received',
      event_id: 'sale:S-2:completed',
      owner_id: 'u1',
      provider_subscription_id: 'I-1',
      plan: 'pro',
      term: 'monthly',
      amount_cents: 2995,
      currency: 'USD',
      provider_reference: 'S-2',
      current_period_end: '2026-09-01T00:00:00Z',
    };
    const s = setup([renewal], ['missing:PAYMENT.SALE.COMPLETED']);
    await s.subscriptions.upsert(stale);

    await s.sweep();
    await s.sweep();

    expect((await s.subscriptions.get('u1'))?.current_period_end).toBe(
      '2026-09-01T00:00:00Z',
    );
    expect(await s.purchases.listByOwner('u1')).toHaveLength(1);
    expect(s.reported.map((r) => r.step)).toContain('notification_setup:1');
  });

  it('reports a record the provider does not know, instead of skipping it', async () => {
    // A sandbox subscription left in a live deployment: nothing can keep it current.
    const s = setup(null);
    await s.subscriptions.upsert(stale);

    expect((await s.sweep()).failed).toBe(1);
    expect(s.reported.map((r) => r.step)).toContain('unknown_to_provider');
  });
});
