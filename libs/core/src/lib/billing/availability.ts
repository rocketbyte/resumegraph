import {
  planAllowance,
  planRenews,
  type MeteredOperation,
  type PlanId,
  type ReservationSource,
  type Usage,
  type UsageView,
} from '../plans.js';

/**
 * Whether one unit of `operation` can be reserved, and from which bucket.
 *
 * The ONE statement of the rule. The meter runs it inside its transaction, and
 * the web app runs it against the owner-facing view to decide whether an AI
 * action can start — so the button and the server cannot disagree about it.
 *
 * The plan's allowance first — the month's, or Free's one-time grant, which
 * `usage` must already hold for Free (`allowanceUsed`). Then purchased
 * credits, but only for a tailoring run: a credit is sold as "one tailored
 * resume", and spending one on an upload would make that description false.
 */
export function decideReservation(
  plan: PlanId,
  usage: Pick<
    Usage,
    'count' | 'source_additions' | 'translations' | 'credit_balance'
  > &
    Partial<Pick<Usage, 'assessments'>>,
  operation: MeteredOperation,
  /**
   * False once a cancelled plan's allowance is over (`allowanceEnded`): the
   * plan's own allowance is skipped and only purchased credits are drawn.
   */
  allowanceOpen = true,
): { source: ReservationSource } | null {
  const used =
    operation === 'run'
      ? usage.count
      : operation === 'translation'
        ? (usage.translations ?? 0)
        : operation === 'assessment'
          ? (usage.assessments ?? 0)
          : (usage.source_additions ?? 0);
  if (allowanceOpen && used < planAllowance(plan, operation))
    return { source: planRenews(plan) ? 'allowance' : 'grant' };
  if (operation === 'run' && usage.credit_balance > 0) {
    return { source: 'credit' };
  }
  return null;
}

export type Availability =
  | { allowed: true; source: ReservationSource }
  | {
      allowed: false;
      /**
       * `plan_suspended`: the paid plan is on hold for a failed payment, so the
       * way forward is fixing the payment, not buying another plan.
       */
      /**
       * `grant_spent`: Free's one-time grant is used up. Unlike a monthly
       * allowance it does not come back, so the way forward is buying.
       */
      /**
       * `account_required`: a guest (#117) has made what a guest may make; an
       * account is how they continue.
       */
      /**
       * `allowance_ended`: the paid plan is cancelled, so its allowance does
       * not come back next month; credits, or a new plan, are the way on.
       */
      reason:
        | 'allowance_spent'
        | 'allowance_ended'
        | 'grant_spent'
        | 'plan_suspended'
        | 'account_required';
    };

/** `decideReservation`, answered from what the owner can see. */
export function availability(
  view: UsageView,
  operation: MeteredOperation,
): Availability {
  // A guest may tailor once and nothing else that draws an allowance.
  if (view.guest) {
    return operation === 'run' && view.guest.tailor
      ? { allowed: true, source: 'grant' }
      : { allowed: false, reason: 'account_required' };
  }
  const decision = decideReservation(
    view.plan,
    {
      count: view.used,
      source_additions: view.source_additions_used ?? 0,
      translations: view.translations_used ?? 0,
      assessments: view.assessments_used ?? 0,
      credit_balance: view.credits,
    },
    operation,
    view.allowance_ended !== true,
  );
  if (decision) return { allowed: true, source: decision.source };
  return {
    allowed: false,
    reason:
      view.subscription?.status === 'suspended'
        ? 'plan_suspended'
        : !planRenews(view.plan)
          ? 'grant_spent'
          : view.renews === false
            ? 'allowance_ended'
            : 'allowance_spent',
  };
}
