import { describe, expect, it } from 'vitest';
import {
  allowanceEnded,
  entitledPlan,
  termForAmount,
  transitionSubscription,
  type SubscriptionEvent,
} from './lifecycle.js';
import type { Subscription } from '../ports/subscription-store.js';

const ctx = { at: '2026-09-18T00:00:00Z', provider: 'paypal' };

const held = (over: Partial<Subscription> = {}): Subscription => ({
  uid: 'u1',
  plan: 'pro',
  term: 'monthly',
  provider: 'paypal',
  provider_subscription_id: 'I-1',
  status: 'active',
  current_period_end: '2026-10-01T00:00:00Z',
  cancel_at_period_end: false,
  revision: 3,
  updated_at: '2026-09-01T00:00:00Z',
  ...over,
});

const base = { event_id: 'e', owner_id: 'u1', provider_subscription_id: 'I-1' };
const ev = {
  activated: (over = {}): SubscriptionEvent => ({
    ...base,
    kind: 'subscription_activated',
    plan: 'pro',
    term: 'monthly',
    current_period_end: '2026-10-01T00:00:00Z',
    ...over,
  }),
  paid: (amount_cents: number, over = {}): SubscriptionEvent => ({
    ...base,
    kind: 'subscription_payment_received',
    plan: 'pro',
    amount_cents,
    currency: 'USD',
    provider_reference: 'S-1',
    current_period_end: '2026-11-01T00:00:00Z',
    ...over,
  }),
  failed: (): SubscriptionEvent => ({
    ...base,
    kind: 'subscription_payment_failed',
    retry_at: '2026-10-06T00:00:00Z',
  }),
  scheduled: (term: 'monthly' | 'quarterly'): SubscriptionEvent => ({
    ...base,
    kind: 'subscription_term_change_scheduled',
    term,
  }),
  cancelled: (): SubscriptionEvent => ({
    ...base,
    kind: 'subscription_cancelled',
    effective_at: '2026-10-01T00:00:00Z',
  }),
  suspended: (): SubscriptionEvent => ({
    ...base,
    kind: 'subscription_suspended',
  }),
  ended: (): SubscriptionEvent => ({ ...base, kind: 'subscription_ended' }),
};

const next = (current: Subscription | null, event: SubscriptionEvent) => {
  const outcome = transitionSubscription(current, event, ctx);
  return outcome.applied ? outcome.next : null;
};

describe('the transition table', () => {
  it.each([
    ['active', ev.failed(), 'past_due'],
    ['past_due', ev.paid(2995), 'active'],
    ['past_due', ev.suspended(), 'suspended'],
    ['suspended', ev.paid(2995), 'active'],
    ['suspended', ev.activated(), 'active'],
    ['active', ev.cancelled(), 'cancelled'],
    ['cancelled', ev.paid(2995), 'cancelled'],
    ['suspended', ev.ended(), 'ended'],
  ] as const)('%s + %s → %s', (from, event, to) => {
    expect(next(held({ status: from }), event)?.status).toBe(to);
  });

  it.each([
    ['ended', ev.paid(2995)],
    ['ended', ev.activated()],
    ['cancelled', ev.activated()],
    ['cancelled', ev.failed()],
    ['suspended', ev.failed()],
    ['cancelled', ev.scheduled('quarterly')],
  ] as const)('%s ignores %s', (from, event) => {
    expect(transitionSubscription(held({ status: from }), event, ctx)).toEqual({
      applied: false,
      reason: 'not_allowed',
    });
  });

  it('ignores anything but an activation for another subscription', () => {
    const outcome = transitionSubscription(
      held(),
      { ...ev.cancelled(), provider_subscription_id: 'I-OLD' },
      ctx,
    );
    expect(outcome).toEqual({ applied: false, reason: 'unknown_subscription' });
  });

  it('lets a new subscription replace an ended one', () => {
    const record = next(
      held({ status: 'ended' }),
      ev.activated({ provider_subscription_id: 'I-2', term: 'annual' }),
    );
    expect(record).toMatchObject({
      provider_subscription_id: 'I-2',
      status: 'active',
      term: 'annual',
      revision: 4,
    });
  });

  it('reports a replay as no change', () => {
    expect(transitionSubscription(held(), ev.activated(), ctx)).toEqual({
      applied: false,
      reason: 'no_change',
    });
  });
});

describe('dates only move forward', () => {
  it('a late activation does not rewind a renewal', () => {
    const renewed = held({ current_period_end: '2026-11-01T00:00:00Z' });
    expect(transitionSubscription(renewed, ev.activated(), ctx).applied).toBe(
      false,
    );
  });
});

describe('a scheduled term switch', () => {
  it('is pending until a payment at its amount', () => {
    const scheduled = next(held(), ev.scheduled('quarterly'));
    expect(scheduled).toMatchObject({
      term: 'monthly',
      pending_term: {
        term: 'quarterly',
        effective_at: '2026-10-01T00:00:00Z',
      },
    });

    const renewed = next(scheduled, ev.paid(7185));
    expect(renewed?.term).toBe('quarterly');
    expect(renewed?.pending_term).toBeUndefined();
    expect(renewed?.current_period_end).toBe('2026-11-01T00:00:00Z');
  });

  it('survives a payment still on the held term', () => {
    const scheduled = next(held(), ev.scheduled('quarterly'));
    expect(next(scheduled, ev.paid(2995))?.pending_term?.term).toBe(
      'quarterly',
    );
  });

  it('is undone by scheduling the held term', () => {
    const scheduled = next(held(), ev.scheduled('quarterly'));
    const undone = next(scheduled, ev.scheduled('monthly'));
    expect(undone?.pending_term).toBeUndefined();
    expect(undone?.term).toBe('monthly');
  });

  it('is discarded by a cancellation', () => {
    const scheduled = next(held(), ev.scheduled('quarterly'));
    expect(next(scheduled, ev.cancelled())?.pending_term).toBeUndefined();
  });
});

describe('a failed payment', () => {
  it('records the retry, and a later payment clears it', () => {
    const due = next(held(), ev.failed());
    expect(due?.payment_retry_at).toBe('2026-10-06T00:00:00Z');
    expect(next(due, ev.paid(2995))?.payment_retry_at).toBeUndefined();
  });
});

describe('records never carry undefined', () => {
  it('omits a period end the provider did not state', () => {
    const record = next(
      null,
      ev.activated({ current_period_end: undefined }),
    ) as Subscription;
    expect(Object.values(record)).not.toContain(undefined);
    expect('current_period_end' in record).toBe(false);
  });
});

describe('entitlement', () => {
  const now = new Date('2026-09-20T00:00:00Z');
  it.each([
    ['active', 'pro'],
    ['past_due', 'pro'],
    ['suspended', 'free'],
    ['ended', 'free'],
  ] as const)('%s → %s', (status, plan) => {
    expect(entitledPlan(held({ status }), now)).toBe(plan);
  });

  it('keeps a cancelled plan until its period end, and not after', () => {
    const cancelled = held({ status: 'cancelled' });
    expect(entitledPlan(cancelled, now)).toBe('pro');
    expect(entitledPlan(cancelled, new Date('2026-10-02T00:00:00Z'))).toBe(
      'free',
    );
  });

  it('gives a cancelled record with no period end nothing to honour', () => {
    const cancelled = held({ status: 'cancelled' });
    delete cancelled.current_period_end;
    expect(entitledPlan(cancelled, now)).toBe('free');
  });

  it('drops an active record left far past its period end with no renewal', () => {
    // Period end Oct 1; the provider retries for days, then would have said so.
    expect(entitledPlan(held(), new Date('2026-10-10T00:00:00Z'))).toBe('pro');
    expect(entitledPlan(held(), new Date('2026-10-30T00:00:00Z'))).toBe('free');
    // A plan granted by hand is not billed, so no renewal is owed.
    expect(
      entitledPlan(
        held({ provider: 'manual' }),
        new Date('2026-10-30T00:00:00Z'),
      ),
    ).toBe('pro');
  });
});

describe("a cancelled plan's allowance", () => {
  it('is recorded as cancelled once, and a redelivery does not move it', () => {
    const first = transitionSubscription(held(), ev.cancelled(), ctx);
    expect(first.applied && first.next.cancelled_at).toBe(ctx.at);
    const again = transitionSubscription(
      first.applied ? first.next : null,
      {
        ...base,
        kind: 'subscription_synced',
        status: 'cancelled',
      },
      { ...ctx, at: '2026-11-02T00:00:00Z' },
    );
    expect(again.applied ? again.next.cancelled_at : ctx.at).toBe(ctx.at);
  });

  it('lasts the month it was cancelled in, and does not renew after', () => {
    const cancelled = held({
      status: 'cancelled',
      cancelled_at: '2026-09-18T00:00:00Z',
      current_period_end: '2026-12-01T00:00:00Z',
    });
    expect(allowanceEnded(cancelled, new Date('2026-09-30T00:00:00Z'))).toBe(
      false,
    );
    expect(allowanceEnded(cancelled, new Date('2026-10-01T00:00:00Z'))).toBe(
      true,
    );
    expect(allowanceEnded(held(), new Date('2026-10-01T00:00:00Z'))).toBe(
      false,
    );
  });
});

describe('termForAmount', () => {
  it('names the term billed at an amount, or none', () => {
    expect(termForAmount('pro', 7185)).toBe('quarterly');
    expect(termForAmount('pro', 1)).toBeNull();
  });
});
