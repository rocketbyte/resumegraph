import { describe, expect, it } from 'vitest';
import { availability } from './availability.js';
import { planLimit, type UsageView } from '../plans.js';

const view = (over: Partial<UsageView> = {}): UsageView => ({
  plan: 'free',
  limit: planLimit('free'),
  used: 0,
  remaining: planLimit('free'),
  source_additions_used: 0,
  period: '2026-09',
  credits: 0,
  subscription: null,
  ...over,
});

describe('availability', () => {
  const spent = { used: planLimit('free') };

  it('draws on the allowance first', () => {
    expect(availability(view({ plan: 'pro' }), 'run')).toEqual({
      allowed: true,
      source: 'allowance',
    });
  });

  it('draws Free from its one-time grant', () => {
    expect(availability(view(), 'run')).toEqual({
      allowed: true,
      source: 'grant',
    });
  });

  it('falls back to a credit for a tailoring run only', () => {
    expect(availability(view({ ...spent, credits: 1 }), 'run')).toEqual({
      allowed: true,
      source: 'credit',
    });
  });

  it('refuses a spent allowance with no credit', () => {
    expect(
      availability(view({ plan: 'pro', used: planLimit('pro') }), 'run'),
    ).toEqual({ allowed: false, reason: 'allowance_spent' });
  });

  it('says a spent free grant does not come back', () => {
    expect(availability(view(spent), 'run')).toEqual({
      allowed: false,
      reason: 'grant_spent',
    });
  });

  it('points a suspended subscriber at their payment, not a plan', () => {
    const suspended = view({
      ...spent,
      subscription: { status: 'suspended', cancel_at_period_end: false },
    });
    expect(availability(suspended, 'run')).toEqual({
      allowed: false,
      reason: 'plan_suspended',
    });
  });
});
