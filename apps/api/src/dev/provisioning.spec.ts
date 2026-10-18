import { describe, expect, it } from 'vitest';
import {
  isPurchasablePlan,
  orderedTerms,
  PLANS,
  type PlanId,
} from '@resumegraph/core';
import { plansLeftAlone, plansToProvision } from './provisioning.js';

describe('what gets provisioned at the provider', () => {
  it('creates one plan for every sellable plan and every term', () => {
    const expected = (Object.keys(PLANS) as PlanId[])
      .filter(isPurchasablePlan)
      .flatMap((plan) =>
        orderedTerms(plan).map(({ term }) => ({ plan, term })),
      );
    expect(plansToProvision()).toEqual(expected);
    expect(plansToProvision().length).toBeGreaterThan(1);
  });

  it('provisions nothing for a plan retired from sale', () => {
    const retired = plansLeftAlone();
    expect(retired.length).toBeGreaterThan(0);
    for (const id of retired) {
      expect(plansToProvision().some((e) => e.plan === id)).toBe(false);
    }
  });

  /*
   * The grandfathering failure this exists to prevent: a retired plan is
   * SKIPPED, never deactivated. Its provider plan is what existing subscribers
   * renew against, and taking it down would stop the billing of people who are
   * still entitled to the allowance they pay for.
   */
  it('reports a retired plan as left alone rather than removed', () => {
    for (const id of plansLeftAlone()) {
      expect(PLANS[id].retired).toBe(true);
      // Still a complete, enforceable catalog entry — just not a sellable one.
      expect(PLANS[id].limit).toBeGreaterThan(0);
    }
  });

  it('provisions nothing for free, which is the absence of a subscription', () => {
    expect(plansToProvision().some((e) => e.plan === 'free')).toBe(false);
  });

  it('is the same set however many times it is asked', () => {
    // Running the command twice must be safe; the decision is what makes it so.
    expect(plansToProvision()).toEqual(plansToProvision());
  });
});
