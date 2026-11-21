import { describe, expect, it } from 'vitest';
import { PLAN_LIMITS, type PaymentEvent } from '@resumegraph/core';
import {
  createInMemoryPaymentState,
  createInMemoryPurchaseStore,
  createInMemorySubscriptionStore,
  createInMemoryUsageCounters,
} from '../dev/memory.js';
import type { PaymentPort } from '@resumegraph/core';
import { makeApplyPaymentEvent } from './apply.js';
import { makeStopRefundedBilling, stoppingRefundedBilling } from './refund.js';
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
  current_period_end: '2099-08-28T00:00:00Z',
};

const payment = (
  id: string,
  amount_cents: number,
  over: Partial<PaymentEvent> = {},
): PaymentEvent =>
  ({
    kind: 'subscription_payment_received',
    event_id: `sale:${id}:completed`,
    owner_id: 'uid-1',
    provider_subscription_id: 'I-1',
    plan: 'pro',
    term: 'monthly',
    amount_cents,
    currency: 'USD',
    provider_reference: id,
    current_period_end: '2099-09-28T00:00:00Z',
    ...over,
  }) as PaymentEvent;

const purchase: PaymentEvent = {
  kind: 'credits_purchased',
  event_id: 'cap:CAP-1:completed',
  owner_id: 'uid-1',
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
      current_period_end: '2099-08-28T00:00:00Z',
      cancel_at_period_end: false,
      revision: 1,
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

  it('records no purchase until money moves', async () => {
    const s = stack();
    await s.apply(activation);
    expect(await s.purchases.listByOwner('uid-1')).toHaveLength(0);
  });

  it('records a payment as a purchase without any payer detail', async () => {
    const s = stack();
    await s.apply(activation);
    await s.apply(payment('S-1', 2995));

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
    expect(JSON.stringify(row)).not.toContain('S-1');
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

    await s.apply({
      ...activation,
      event_id: 'sub:I-2:active',
      provider_subscription_id: 'I-2',
    });
    // Re-subscribing must not leave the account still winding down.
    expect((await s.view('uid-1')).subscription?.cancel_at_period_end).toBe(
      false,
    );
  });
});

describe('a scheduled term switch', () => {
  const scheduled = (
    term: 'monthly' | 'quarterly',
    at: string,
  ): PaymentEvent => ({
    kind: 'subscription_term_change_scheduled',
    event_id: `sub:I-1:plan:P-${term}:${at}`,
    owner_id: 'uid-1',
    term,
    provider_subscription_id: 'I-1',
  });

  it('is pending until the renewal at its amount applies it', async () => {
    const s = stack();
    await s.apply(activation);

    expect(await s.apply(scheduled('quarterly', 't1'))).toBe(true);
    let view = await s.view('uid-1');
    expect(view.subscription).toMatchObject({
      term: 'monthly',
      pending_term: {
        term: 'quarterly',
        effective_at: activation.current_period_end,
      },
    });
    expect(view.limit).toBe(PLAN_LIMITS.pro);
    expect(await s.purchases.listByOwner('uid-1')).toHaveLength(0);

    await s.apply(payment('S-2', 7185, { term: 'quarterly' }));
    view = await s.view('uid-1');
    expect(view.subscription?.term).toBe('quarterly');
    expect(view.subscription?.pending_term).toBeUndefined();
    const [row] = await s.purchases.listByOwner('uid-1');
    expect(row).toMatchObject({
      amount_cents: 7185,
      item: { kind: 'subscription', plan: 'pro', term: 'quarterly' },
    });
  });

  it('is undone by switching back before the renewal', async () => {
    const s = stack();
    await s.apply(activation);
    await s.apply(scheduled('quarterly', 't1'));
    await s.apply(scheduled('monthly', 't2'));
    const view = await s.view('uid-1');
    expect(view.subscription?.term).toBe('monthly');
    expect(view.subscription?.pending_term).toBeUndefined();
  });
});

describe('a renewal', () => {
  it('advances the period and records one purchase from either path', async () => {
    const s = stack();
    await s.apply(activation);
    expect(await s.apply(payment('S-1', 2995))).toBe(true);
    expect(await s.apply(payment('S-1', 2995))).toBe(false);

    expect((await s.view('uid-1')).subscription?.current_period_end).toBe(
      '2099-09-28T00:00:00Z',
    );
    expect(await s.purchases.listByOwner('uid-1')).toHaveLength(1);
  });

  it('records a first payment notified before its activation', async () => {
    const s = stack();
    await s.apply(payment('S-1', 2995));
    await s.apply(activation);
    expect(await s.purchases.listByOwner('uid-1')).toHaveLength(1);
    expect((await s.view('uid-1')).plan).toBe('pro');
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
      effective_at: '2099-08-28T00:00:00Z',
    });

    const view = await s.view('uid-1');
    // Cancelling on day 2 does not forfeit day 30.
    expect(view.plan).toBe('pro');
    expect(view.limit).toBe(PLAN_LIMITS.pro);
    expect(view.subscription?.status).toBe('cancelled');
    expect(view.subscription?.cancel_at_period_end).toBe(true);
  });

  it('stops at the period end even when no ended notification arrives', async () => {
    const s = stack();
    await s.apply(activation);
    await s.apply({
      kind: 'subscription_cancelled',
      event_id: 'sub:I-1:cancelled',
      owner_id: 'uid-1',
      provider_subscription_id: 'I-1',
      effective_at: '2020-01-01T00:00:00Z',
    });
    expect((await s.view('uid-1')).plan).toBe('free');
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
    expect((await s.view('uid-1')).subscription?.revision).toBe(1);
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
    expect((await s.view('uid-1')).subscription?.revision).toBe(1);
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

describe('refunds and cancellation (#163)', () => {
  /** The stack with a clock and the refund wiring production uses. */
  function billed() {
    const subscriptions = createInMemorySubscriptionStore();
    const counters = createInMemoryUsageCounters();
    const state = createInMemoryPaymentState(
      subscriptions,
      createInMemoryPurchaseStore(),
      counters,
    );
    let at = '2026-09-21T00:00:00Z';
    const cancelled: string[] = [];
    const port = {
      async cancelSubscription(id: string) {
        cancelled.push(id);
        return null;
      },
    } as unknown as PaymentPort;
    const apply = stoppingRefundedBilling(
      makeApplyPaymentEvent(state, 'paypal', () => new Date(at)),
      makeStopRefundedBilling(port, subscriptions),
    );
    return {
      apply,
      cancelled,
      view: makeUsageView(counters, subscriptions),
      at: (when: string) => (at = when),
    };
  }
  const refund = (reference: string): PaymentEvent => ({
    kind: 'payment_refunded',
    event_id: `ref:${reference}:refunded`,
    owner_id: 'uid-1',
    provider_reference: reference,
  });
  const monthly = (id: string, periodEnd: string) =>
    payment(id, 2995, { current_period_end: periodEnd });

  it('ends the plan when the current payment is refunded, stops billing, and keeps bought credits', async () => {
    const s = billed();
    await s.apply(purchase);
    await s.apply({
      ...activation,
      current_period_end: '2026-10-21T00:00:00Z',
    });
    await s.apply(monthly('S-1', '2026-10-21T00:00:00Z'));

    s.at('2026-09-25T00:00:00Z');
    await s.apply(refund('S-1'));

    const view = await s.view('uid-1');
    expect(view.plan).toBe('free');
    expect(view.subscription?.status).toBe('ended');
    expect(view.credits).toBe(1);
    expect(s.cancelled).toEqual(['I-1']);
    // A redelivered refund asks nothing more of the provider.
    await s.apply(refund('S-1'));
    expect(s.cancelled).toEqual(['I-1']);
  });

  it('leaves the plan when an earlier period is refunded', async () => {
    const s = billed();
    await s.apply({
      ...activation,
      current_period_end: '2026-10-21T00:00:00Z',
    });
    await s.apply(monthly('S-1', '2026-10-21T00:00:00Z'));
    s.at('2026-10-21T00:00:00Z');
    await s.apply(monthly('S-2', '2026-11-21T00:00:00Z'));

    await s.apply(refund('S-1'));

    expect((await s.view('uid-1')).subscription?.status).toBe('active');
    expect(s.cancelled).toEqual([]);
  });

  it('keeps bought credits through a cancellation, and adds to them on a new plan', async () => {
    const s = billed();
    await s.apply(purchase);
    await s.apply(activation);
    await s.apply({
      kind: 'subscription_ended',
      event_id: 'sub:I-1:ended',
      owner_id: 'uid-1',
      provider_subscription_id: 'I-1',
    });
    await s.apply({
      ...activation,
      event_id: 'sub:I-2:active',
      provider_subscription_id: 'I-2',
    });
    await s.apply({
      ...purchase,
      event_id: 'cap:CAP-2:completed',
      provider_reference: 'CAP-2',
      credits: 10,
    });

    const view = await s.view('uid-1');
    expect(view.plan).toBe('pro');
    expect(view.credits).toBe(11);
  });
});
