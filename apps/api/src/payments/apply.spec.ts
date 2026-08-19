import { describe, expect, it } from 'vitest';
import { PLAN_LIMITS, type PaymentEvent } from '@cvgs/core';
import {
  createInMemoryPaymentState,
  createInMemoryPurchaseStore,
  createInMemorySubscriptionStore,
  createInMemoryUsageCounters,
} from '../dev/memory.js';
import { makeApplyPaymentEvent } from './apply.js';
import { makeUsageView } from '../metering/policy.js';

function stack() {
  const subscriptions = createInMemorySubscriptionStore();
  const purchases = createInMemoryPurchaseStore();
  const counters = createInMemoryUsageCounters();
  const state = createInMemoryPaymentState(subscriptions, purchases, counters);
  return {
    subscriptions,
    purchases,
    counters,
    apply: makeApplyPaymentEvent(state, 'paypal'),
    view: makeUsageView(counters, subscriptions),
  };
}

const activation: PaymentEvent = {
  kind: 'subscription_activated',
  event_id: 'sub:I-1:active',
  owner_id: 'uid-1',
  plan: 'pro',
  provider_subscription_id: 'I-1',
  current_period_end: '2026-08-28T00:00:00Z',
};

const purchase: PaymentEvent = {
  kind: 'credits_purchased',
  event_id: 'cap:CAP-1:completed',
  owner_id: 'uid-1',
  pack: 'single',
  credits: 1,
  amount_cents: 200,
  provider_reference: 'CAP-1',
};

describe('applying a subscription activation', () => {
  it('records the subscription and raises the enforced cap', async () => {
    const s = stack();
    expect(await s.apply(activation)).toBe(true);

    const view = await s.view('uid-1');
    expect(view.plan).toBe('pro');
    expect(view.limit).toBe(PLAN_LIMITS.pro);
    expect(view.subscription).toEqual({
      status: 'active',
      /*
       * An activation that names no term describes a monthly subscription —
       * which is what it is. The owner-facing view carries it so the account
       * screen can state the amount that reaches a statement, and the METER
       * still reads only `plan`, which is why the cap above is unaffected.
       */
      term: 'monthly',
      current_period_end: '2026-08-28T00:00:00Z',
      cancel_at_period_end: false,
    });
  });

  it('carries the term the provider named, and meters the plan regardless', async () => {
    const s = stack();
    await s.apply({ ...activation, term: 'annual' });

    const view = await s.view('uid-1');
    expect(view.subscription?.term).toBe('annual');
    // A longer term is a cheaper way to pay for the same plan, not a bigger one.
    expect(view.limit).toBe(PLAN_LIMITS.pro);
  });

  it('records a purchase without any payer detail', async () => {
    const s = stack();
    await s.apply(activation);

    const [row] = await s.purchases.listByOwner('uid-1');
    // The term is recorded, and the amount is what the term actually bills —
    // not a per-month rate, so a history line matches the statement.
    expect(row.item).toEqual({
      kind: 'subscription',
      plan: 'pro',
      term: 'monthly',
    });
    expect(row.amount_cents).toBe(2995);
    // The owner-facing row carries no provider reference and no payer identity.
    expect(JSON.stringify(row)).not.toContain('I-1');
    expect(JSON.stringify(row)).not.toMatch(/payer|email|card/i);
  });

  it('clears a pending cancellation when the account re-subscribes', async () => {
    const s = stack();
    await s.apply(activation);
    await s.apply({
      kind: 'subscription_cancelled',
      event_id: 'sub:I-1:cancelled',
      owner_id: 'uid-1',
      provider_subscription_id: 'I-1',
    });
    expect((await s.view('uid-1')).subscription?.cancel_at_period_end).toBe(
      true,
    );

    await s.apply({ ...activation, event_id: 'sub:I-2:active' });
    // Re-subscribing must not leave the account still winding down.
    expect((await s.view('uid-1')).subscription?.cancel_at_period_end).toBe(
      false,
    );
  });
});

describe('applying a cancellation', () => {
  it('keeps the plan in force and marks the end date', async () => {
    const s = stack();
    await s.apply(activation);
    await s.apply({
      kind: 'subscription_cancelled',
      event_id: 'sub:I-1:cancelled',
      owner_id: 'uid-1',
      provider_subscription_id: 'I-1',
      effective_at: '2026-08-28T00:00:00Z',
    });

    const view = await s.view('uid-1');
    // Cancelling on day 2 does not forfeit day 30.
    expect(view.plan).toBe('pro');
    expect(view.limit).toBe(PLAN_LIMITS.pro);
    expect(view.subscription?.status).toBe('cancelled');
    expect(view.subscription?.cancel_at_period_end).toBe(true);
  });

  it('drops the account to free only when the subscription ends', async () => {
    const s = stack();
    await s.apply(activation);
    await s.apply({
      kind: 'subscription_ended',
      event_id: 'sub:I-1:ended',
      owner_id: 'uid-1',
      provider_subscription_id: 'I-1',
    });

    const view = await s.view('uid-1');
    expect(view.plan).toBe('free');
    expect(view.limit).toBe(PLAN_LIMITS.free);
  });
});

describe('applying a credit purchase', () => {
  it('adds the credits and records the purchase', async () => {
    const s = stack();
    expect(await s.apply(purchase)).toBe(true);
    expect((await s.view('uid-1')).credits).toBe(1);
    expect((await s.purchases.listByOwner('uid-1'))[0].amount_cents).toBe(200);
  });

  it('reverses on refund, clamped at zero', async () => {
    const s = stack();
    await s.apply(purchase);
    await s.apply({
      kind: 'payment_refunded',
      event_id: 'ref:CAP-1:refunded',
      owner_id: 'uid-1',
      provider_reference: 'CAP-1',
    });

    expect((await s.view('uid-1')).credits).toBe(0);
    expect((await s.purchases.listByOwner('uid-1'))[0].status).toBe('refunded');
  });

  it('does not push a spent credit into a negative balance', async () => {
    const s = stack();
    await s.apply(purchase);
    // Spend it: burn the free allowance, then the credit.
    const meterCounters = s.counters;
    for (let i = 0; i < PLAN_LIMITS.free; i++) {
      await meterCounters.withUsage('uid-1', (c) => ({
        next: { ...c, count: c.count + 1 },
        value: undefined,
      }));
    }
    await meterCounters.withUsage('uid-1', (c) => ({
      next: { ...c, credit_balance: c.credit_balance - 1 },
      value: undefined,
    }));

    await s.apply({
      kind: 'payment_refunded',
      event_id: 'ref:CAP-1:refunded',
      owner_id: 'uid-1',
      provider_reference: 'CAP-1',
    });
    // A negative balance would silently eat the next month's allowance.
    expect((await s.view('uid-1')).credits).toBe(0);
  });
});

describe('idempotency', () => {
  it('applies a redelivered activation exactly once', async () => {
    const s = stack();
    expect(await s.apply(activation)).toBe(true);
    expect(await s.apply(activation)).toBe(false);
    // One purchase row, not two — the provider retries a non-2xx 25 times.
    expect(await s.purchases.listByOwner('uid-1')).toHaveLength(1);
  });

  it('does not double-credit a redelivered purchase', async () => {
    const s = stack();
    await s.apply(purchase);
    await s.apply(purchase);
    await s.apply(purchase);
    expect((await s.view('uid-1')).credits).toBe(1);
  });

  it('converges when the return path and the webhook describe one outcome', async () => {
    const s = stack();
    // Same underlying activation, reached by both paths. The adapter derives the
    // id from the provider reference plus the resulting state precisely so these
    // collide — the return path never sees PayPal's own event id.
    const fromReturn = { ...activation };
    const fromWebhook = { ...activation };

    expect(await s.apply(fromReturn)).toBe(true);
    expect(await s.apply(fromWebhook)).toBe(false);
    expect(await s.purchases.listByOwner('uid-1')).toHaveLength(1);
  });

  it('records the event even when there is nothing to change', async () => {
    const s = stack();
    // A cancellation for an account with no subscription record. Applying must
    // still consume the event, or the provider re-asks for three days.
    const orphan: PaymentEvent = {
      kind: 'subscription_cancelled',
      event_id: 'sub:I-9:cancelled',
      owner_id: 'uid-9',
      provider_subscription_id: 'I-9',
    };
    expect(await s.apply(orphan)).toBe(true);
    expect(await s.apply(orphan)).toBe(false);
  });
});
