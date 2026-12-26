import { describe, expect, it } from 'vitest';
import {
  allowanceEndsBeforePlan,
  allowanceLow,
  allowanceReturnsOn,
  availability,
  decideReservation,
} from './availability.js';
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

describe('a cover letter', () => {
  const counters = (over: Partial<Record<string, number>> = {}) => ({
    count: 0,
    source_additions: 0,
    translations: 0,
    assessments: 0,
    credit_balance: 0,
    ...over,
  });

  it('is unlimited on Pro and draws no resume, even with none left', () => {
    const spent = counters({ count: planLimit('pro'), credit_balance: 3 });
    expect(decideReservation('pro', spent, 'cover_letter')).toEqual({
      operation: 'cover_letter',
      source: 'allowance',
    });
  });

  it('draws what a resume draws on Free', () => {
    expect(decideReservation('free', counters(), 'cover_letter')).toEqual({
      operation: 'run',
      source: 'grant',
    });
    const spent = counters({ count: planLimit('free') });
    expect(decideReservation('free', spent, 'cover_letter')).toBeNull();
  });

  it('comes with the credit that paid for its resume, before anything is drawn', () => {
    expect(
      decideReservation('free', counters(), 'cover_letter', {
        letterIncluded: true,
      }),
    ).toEqual({ operation: 'cover_letter', source: 'included' });
  });

  it('is a credit, or nothing, once a cancelled plan has ended', () => {
    const ended = { allowanceOpen: false };
    expect(
      decideReservation('pro', counters(), 'cover_letter', ended),
    ).toBeNull();
    expect(
      decideReservation(
        'pro',
        counters({ credit_balance: 1 }),
        'cover_letter',
        ended,
      ),
    ).toMatchObject({ source: 'credit' });
  });
});

describe('the monthly window', () => {
  const pro = (over: Partial<UsageView> = {}) =>
    view({ plan: 'pro', limit: 300, remaining: 300, ...over });

  it('returns on the first of the month after the one being counted', () => {
    expect(allowanceReturnsOn(pro({ period: '2026-09' }))).toBe('2026-10-01');
    expect(allowanceReturnsOn(pro({ period: '2026-12' }))).toBe('2027-01-01');
  });

  it('has no return date on Free or a cancelled plan', () => {
    expect(allowanceReturnsOn(view())).toBeNull();
    expect(allowanceReturnsOn(pro({ renews: false }))).toBeNull();
  });

  it('ends with the month once cancelled, unless the plan ends first', () => {
    const cancelled = (current_period_end: string) =>
      allowanceEndsBeforePlan(
        pro({
          period: '2026-12',
          renews: false,
          subscription: {
            status: 'cancelled',
            cancel_at_period_end: true,
            current_period_end,
          },
        }),
      );
    expect(cancelled('2027-06-14T00:00:00Z')).toBe('2026-12-31');
    expect(cancelled('2026-12-20T00:00:00Z')).toBeNull();
  });

  it('runs low at a tenth of the allowance, and never later than one', () => {
    expect(allowanceLow(pro({ remaining: 31 }))).toBe(false);
    expect(allowanceLow(pro({ remaining: 30 }))).toBe(true);
    expect(allowanceLow(view({ remaining: 2 }))).toBe(false);
    expect(allowanceLow(view({ remaining: 1 }))).toBe(true);
  });
});
