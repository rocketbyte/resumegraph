import { z } from 'zod';

/** Monthly run limit per plan. Data — change without touching code. */
export const PLAN_LIMITS = {
  free: 3,
  pro: 100,
} as const;

export type PlanId = keyof typeof PLAN_LIMITS;
export const PlanIdSchema = z.enum(['free', 'pro']);

export function planLimit(plan: PlanId): number {
  return PLAN_LIMITS[plan];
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
