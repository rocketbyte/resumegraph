import { z } from 'zod';

/**
 * The plan catalog: the enforced monthly run limit **and** what the account
 * screen shows about the plan. Data — change without touching code.
 *
 * `includes` states only what the product actually does. No "unlimited" while a
 * cap is enforced, and no feature that does not exist: a product whose central
 * claim is that it never invents experience cannot advertise features it lacks.
 * The resume allowance repeats `limit` so the two can never drift.
 *
 * `price_cents` is **display data**. Nothing here charges anyone — payment is a
 * separate, later capability.
 */
export const PLANS = {
  free: {
    name: 'Free',
    price_cents: 0,
    currency: 'USD',
    cadence: 'month',
    limit: 3,
    includes: [
      '3 tailored resumes per month',
      'Interview-grounded rewriting — never invented experience',
      'Cover letters from a finished resume',
      'ATS-safe plain-text copy out',
    ],
  },
  pro: {
    name: 'Pro',
    price_cents: 1900,
    currency: 'USD',
    cadence: 'month',
    limit: 100,
    includes: [
      '100 tailored resumes per month',
      'Interview-grounded rewriting — never invented experience',
      'Cover letters from a finished resume',
      'ATS-safe plain-text copy out',
    ],
  },
} as const;

export type PlanId = keyof typeof PLANS;
export type PlanDetails = (typeof PLANS)[PlanId];

export const PlanIdSchema = z.enum(['free', 'pro']);

/** Monthly run limit per plan. Kept as a projection of the catalog, not a second source. */
export const PLAN_LIMITS: Record<PlanId, number> = {
  free: PLANS.free.limit,
  pro: PLANS.pro.limit,
};

export function planLimit(plan: PlanId): number {
  return PLANS[plan].limit;
}

export function planDetails(plan: PlanId): PlanDetails {
  return PLANS[plan];
}

/** `1900` → `$19`, `0` → `$0`. Whole dollars stay whole — no `$19.00` noise. */
export function formatPrice(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

/** `YYYY-MM` billing period for a given instant (UTC). */
export function currentPeriod(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/** Per-user usage counter (not PII; keyed on uid). */
export const UsageSchema = z.object({
  uid: z.string().min(1),
  plan: PlanIdSchema,
  period: z.string(),
  count: z.int().min(0),
});
export type Usage = z.infer<typeof UsageSchema>;

/** The owner-facing view of plan + remaining quota. */
export const UsageViewSchema = z.object({
  plan: PlanIdSchema,
  limit: z.int(),
  used: z.int(),
  remaining: z.int(),
  period: z.string(),
});
export type UsageView = z.infer<typeof UsageViewSchema>;
