import { describe, expect, it } from 'vitest';
import type { SubscriptionView, UsageView } from '@cvgs/core';
import { describeTransition } from './transitions';

const view = (subscription: Partial<SubscriptionView> | null): UsageView => ({
  plan: 'pro',
  limit: 30,
  used: 0,
  remaining: 30,
  period: '2026-09',
  credits: 0,
  subscription: subscription && {
    status: 'active',
    term: 'monthly',
    current_period_end: '2026-10-01T00:00:00Z',
    cancel_at_period_end: false,
    revision: 1,
    ...subscription,
  },
});

describe('describeTransition', () => {
  it('stays quiet when the revision has not moved', () => {
    expect(describeTransition(view({}), view({}))).toBeNull();
  });

  it('welcomes a first activation', () => {
    expect(describeTransition(view(null), view({}))).toMatch(/welcome to pro/i);
  });

  it('announces a recovered payment', () => {
    expect(
      describeTransition(
        view({ status: 'past_due' }),
        view({ status: 'active', revision: 2 }),
      ),
    ).toMatch(/payment received/i);
  });

  it('announces a scheduled switch, then the switch applied', () => {
    const scheduled = view({
      pending_term: { term: 'quarterly', effective_at: '2026-10-01T00:00:00Z' },
      revision: 2,
    });
    expect(describeTransition(view({}), scheduled)).toMatch(
      /switch to quarterly billing scheduled/i,
    );
    expect(
      describeTransition(
        scheduled,
        view({
          term: 'quarterly',
          current_period_end: '2027-01-01T00:00:00Z',
          revision: 3,
        }),
      ),
    ).toMatch(/now on quarterly billing/i);
  });

  it('announces a renewal', () => {
    expect(
      describeTransition(
        view({}),
        view({ current_period_end: '2026-11-01T00:00:00Z', revision: 2 }),
      ),
    ).toMatch(/renewed/i);
  });

  it('leaves a failed payment to the banner', () => {
    expect(
      describeTransition(view({}), view({ status: 'past_due', revision: 2 })),
    ).toBeNull();
  });
});
