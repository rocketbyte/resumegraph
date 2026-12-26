import {
  allowanceDrawn,
  planAllowance,
  planRenews,
  type MeteredOperation,
  type PlanId,
  type ReservationSource,
  type Usage,
  type UsageView,
} from '../plans.js';

type Counters = Pick<
  Usage,
  'count' | 'source_additions' | 'translations' | 'credit_balance'
> &
  Partial<Pick<Usage, 'assessments' | 'cover_letters'>>;

/** What has been used of the allowance `operation` keeps. */
export function usedOf(
  usage: Omit<Counters, 'credit_balance'>,
  operation: MeteredOperation,
): number {
  switch (operation) {
    case 'run':
      return usage.count;
    case 'translation':
      return usage.translations ?? 0;
    case 'assessment':
      return usage.assessments ?? 0;
    case 'source_addition':
      return usage.source_additions ?? 0;
    case 'cover_letter':
      return usage.cover_letters ?? 0;
  }
}

export interface ReservationTerms {
  /**
   * False once a cancelled plan's allowance is over (`allowanceEnded`): the
   * plan's own allowance is skipped and only purchased credits are drawn.
   */
  allowanceOpen?: boolean;
  /** The letter is the one included with the credit that paid for its resume. */
  letterIncluded?: boolean;
}

/**
 * Whether one unit of `operation` can be reserved, and from which bucket.
 *
 * The ONE statement of the rule. The meter runs it inside its transaction, and
 * the web app runs it against the owner-facing view to decide whether an AI
 * action can start — so the button and the server cannot disagree about it.
 *
 * Yields the allowance that was drawn as well as its source: a letter on a plan
 * whose letters share the resumes is a `run` spent, and is refunded as one.
 *
 * In order: a plan's unlimited letters; the letter a credit includes; the
 * plan's allowance — the month's, or Free's one-time grant, which `usage` must
 * already hold for Free (`allowanceUsed`); then purchased credits, but only for
 * a resume or a letter: a credit is sold as "one matched resume and its cover
 * letter", and spending one on an upload would make that description false.
 */
export function decideReservation(
  plan: PlanId,
  usage: Counters,
  operation: MeteredOperation,
  { allowanceOpen = true, letterIncluded = false }: ReservationTerms = {},
): { operation: MeteredOperation; source: ReservationSource } | null {
  const drawn = allowanceDrawn(plan, operation);
  const limit = planAllowance(plan, operation);
  const own = planRenews(plan) ? 'allowance' : 'grant';

  if (allowanceOpen && limit === null) return { operation: drawn, source: own };
  if (operation === 'cover_letter' && letterIncluded)
    return { operation, source: 'included' };
  if (allowanceOpen && limit !== null && usedOf(usage, drawn) < limit)
    return { operation: drawn, source: own };
  if (
    (operation === 'run' || operation === 'cover_letter') &&
    usage.credit_balance > 0
  ) {
    return { operation: drawn, source: 'credit' };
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
  { letterIncluded }: Pick<ReservationTerms, 'letterIncluded'> = {},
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
    { allowanceOpen: view.allowance_ended !== true, letterIncluded },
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

/**
 * The day (`YYYY-MM-DD`, UTC) a monthly allowance is full again, or null when
 * it does not come back: Free's grant, or a cancelled plan's.
 *
 * Worked out from the period the meter reports rather than from the reader's
 * clock, so the date shown and the day it happens cannot differ.
 */
export function allowanceReturnsOn(view: UsageView): string | null {
  if (!planRenews(view.plan) || view.renews === false) return null;
  const period = /^(\d{4})-(\d{2})$/.exec(view.period);
  if (!period) return null;
  // Months count from zero, so this month's number names the next one.
  const next = new Date(Date.UTC(Number(period[1]), Number(period[2]), 1));
  return next.toISOString().slice(0, 10);
}

/**
 * The last day (`YYYY-MM-DD`, UTC) a cancelled plan's allowance can be used,
 * when that is before the plan itself ends: the end of the month being counted,
 * because a cancelled allowance does not renew. Null when the plan ends first,
 * so its own end is the only date to give.
 */
export function allowanceEndsBeforePlan(view: UsageView): string | null {
  const period = /^(\d{4})-(\d{2})$/.exec(view.period);
  if (!planRenews(view.plan) || !period) return null;
  // Day zero of the next month is this month's last.
  const last = new Date(Date.UTC(Number(period[1]), Number(period[2]), 0));
  const day = last.toISOString().slice(0, 10);
  const planEnds = view.subscription?.current_period_end;
  return planEnds && planEnds.slice(0, 10) <= day ? null : day;
}

/** Whether the resumes are running low: a tenth left, and never later than one. */
export function allowanceLow(
  view: Pick<UsageView, 'remaining' | 'limit'>,
): boolean {
  return view.remaining <= Math.max(1, Math.floor(view.limit / 10));
}
