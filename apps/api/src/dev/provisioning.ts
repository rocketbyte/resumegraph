import {
  isPurchasablePlan,
  orderedTerms,
  PLANS,
  type BillingTerm,
  type PlanId,
} from '@resumegraph/core';

/**
 * What `sync-payment-plans` is responsible for at the provider.
 *
 * Its own module because the command itself runs on import — it is a script,
 * deliberately, so that provisioning is never a side effect of a cold start —
 * and this decision has to be assertable without a conversation with a live
 * merchant account.
 */

/** One provider plan per SELLABLE plan and term. */
export function plansToProvision(): { plan: PlanId; term: BillingTerm }[] {
  return (Object.keys(PLANS) as PlanId[])
    .filter(isPurchasablePlan)
    .flatMap((plan) =>
      // Each term carries its own interval and amount, so each is its own plan.
      orderedTerms(plan).map(({ term }) => ({ plan, term })),
    );
}

/**
 * The plans this command deliberately does NOT touch.
 *
 * Skipping is ALL that happens to a retired plan — its existing provider plan
 * is left ACTIVE, because grandfathered subscribers still renew against it and
 * deactivating it would stop the billing of people who are still entitled to
 * the allowance they are paying for.
 */
export function plansLeftAlone(): PlanId[] {
  return (Object.keys(PLANS) as PlanId[]).filter((id) => PLANS[id].retired);
}
