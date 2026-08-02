import { z } from 'zod';

/**
 * Entitlements a plan can grant.
 *
 * Machine-readable, and deliberately NOT the same list as `includes`. `includes`
 * is advertising and may only name capabilities that ship today; a grant records
 * a pricing decision and may precede the feature that reads it.
 *
 * `template_export` was granted for two changes before anything read it.
 * `resume-template-editor` (#29) honors it, and reads it under its own name: it
 * gates **exporting** a designed resume, not choosing a template or editing one —
 * every plan has the designer. So the plans that grant it now advertise it.
 *
 * The test that keeps the two honest asserts a granted-but-unbuilt entitlement is
 * absent from `includes`.
 */
export const ENTITLEMENTS = ['template_export'] as const;
export type Entitlement = (typeof ENTITLEMENTS)[number];

/**
 * The subscription catalog: the enforced monthly run limit, the entitlements the
 * plan grants, and what the account screen and the marketing page show. Data —
 * change a price or an allowance here and both surfaces follow.
 *
 * `includes` states only what the product actually does. No "unlimited" while a
 * cap is enforced, and no feature that does not exist: a product whose central
 * claim is that it never invents experience cannot advertise features it lacks.
 * The resume allowance repeats `limit` so the two can never drift.
 *
 * `tagline` is positioning — who the plan suits — and `featured` is which plan a
 * surface emphasizes. Both live here for the same reason the price does: two
 * surfaces render this catalog, and an emphasis decision made inside one renderer
 * is an emphasis the other silently disagrees with. The tagline is bound by the
 * same honesty rule as `includes`, and more tightly: it may not name a capability
 * at all, because a claim outside `includes` escapes the rule that governs claims.
 * These tiers differ by allowance, which is true and enforced; differentiating
 * them by feature would require the features to exist.
 *
 * `free` is the ABSENCE of a subscription, not a zero-amount one. It is in this
 * catalog because it has a limit to enforce and a card to render; it is not
 * purchasable, and `isPurchasablePlan` is what checkout asks.
 *
 * This catalog holds NO payment-provider identifier. The provider assigns its own
 * plan ids, and mapping to them is adapter configuration — otherwise the
 * framework-free layer would carry one merchant account's identifiers and the
 * sandbox catalog would differ from the production one.
 */
export const PLANS = {
  free: {
    name: 'Free',
    tagline: 'See what it does before you pay anything.',
    featured: false,
    price_cents: 0,
    currency: 'USD',
    cadence: 'month',
    limit: 3,
    source_additions: 5,
    grants: [] as readonly Entitlement[],
    includes: [
      '3 tailored resumes per month',
      '5 resumes added to your global resume per month',
      'Interview-grounded rewriting — never invented experience',
      'Cover letters from a finished resume',
      'Editable resume templates — you set the type, the layout stays ATS-safe',
      'ATS-safe plain-text copy out',
    ],
  },
  starter: {
    name: 'Starter',
    tagline: 'Perfect for a focused job search.',
    featured: false,
    price_cents: 2000,
    currency: 'USD',
    cadence: 'month',
    limit: 30,
    source_additions: 30,
    grants: ['template_export'] as readonly Entitlement[],
    includes: [
      '30 tailored resumes per month',
      '30 resumes added to your global resume per month',
      'Interview-grounded rewriting — never invented experience',
      'Cover letters from a finished resume',
      'Editable resume templates — you set the type, the layout stays ATS-safe',
      'Export your designed resume, print-ready',
      'ATS-safe plain-text copy out',
    ],
  },
  pro: {
    name: 'Pro',
    tagline: 'For a search running at full pace.',
    featured: true,
    price_cents: 5000,
    currency: 'USD',
    cadence: 'month',
    limit: 150,
    source_additions: 150,
    grants: ['template_export'] as readonly Entitlement[],
    includes: [
      '150 tailored resumes per month',
      '150 resumes added to your global resume per month',
      'Interview-grounded rewriting — never invented experience',
      'Cover letters from a finished resume',
      'Editable resume templates — you set the type, the layout stays ATS-safe',
      'Export your designed resume, print-ready',
      'ATS-safe plain-text copy out',
    ],
  },
} as const;

export type PlanId = keyof typeof PLANS;
export type PlanDetails = (typeof PLANS)[PlanId];

export const PlanIdSchema = z.enum(['free', 'starter', 'pro']);

/**
 * One-time products. A pack grants resume **credits**: they are spent only after
 * the month's allowance is gone, and they never expire.
 *
 * Deliberately a separate catalog rather than a `kind` field on `PLANS`. A pack
 * has no cadence and no monthly limit, and a plan grants no credits; one shape
 * covering both would make half the fields meaningless in each case and would let
 * a pack be passed where the meter expects a plan.
 */
export const PACKS = {
  single: {
    name: 'Single resume',
    price_cents: 200,
    currency: 'USD',
    credits: 1,
    includes: [
      'One tailored resume, whenever you need it',
      'Used only after your monthly allowance runs out',
      'Never expires',
    ],
  },
} as const;

export type PackId = keyof typeof PACKS;
export type PackDetails = (typeof PACKS)[PackId];

export const PackIdSchema = z.enum(['single']);

/** Monthly run limit per plan. Kept as a projection of the catalog, not a second source. */
export const PLAN_LIMITS: Record<PlanId, number> = {
  free: PLANS.free.limit,
  starter: PLANS.starter.limit,
  pro: PLANS.pro.limit,
};

export function planLimit(plan: PlanId): number {
  return PLANS[plan].limit;
}

/**
 * How many resumes a plan may fold into the career record each month.
 *
 * Deliberately NOT the tailoring allowance (`profile-ingestion`, #41). A plan
 * that advertises "30 tailored resumes" and quietly spends one of them on an
 * upload has made its own advertisement false — the specific failure that
 * `payments-checkout` (#25) and `web-account-settings` (#21) were both written to
 * avoid, since `includes` may only name capabilities that really ship.
 *
 * Free is set so that onboarding — one document plus a few resumes the candidate
 * already made here — completes inside it. A candidate who cannot build a record
 * cannot evaluate the product.
 */
export function planSourceAdditions(plan: PlanId): number {
  return PLANS[plan].source_additions;
}

/** Which metered operation a reservation is for. */
export const METERED_OPERATIONS = ['run', 'source_addition'] as const;
export type MeteredOperation = (typeof METERED_OPERATIONS)[number];
export const MeteredOperationSchema = z.enum(METERED_OPERATIONS);

/** The monthly allowance for one operation on one plan. */
export function planAllowance(
  plan: PlanId,
  operation: MeteredOperation,
): number {
  return operation === 'run' ? planLimit(plan) : planSourceAdditions(plan);
}

export function planDetails(plan: PlanId): PlanDetails {
  return PLANS[plan];
}

/** A catalog entry paired with the id that addresses it. */
export interface OrderedEntry<Id extends string, Details> {
  id: Id;
  details: Details;
}

/**
 * The catalog in the order a buyer should read it: cheapest first.
 *
 * Derived from `price_cents` rather than from declaration order, which is what
 * every surface used to iterate. That order happened to be ascending and was
 * never required to stay that way — inserting a tier in the wrong place would
 * have silently reordered the account screen and the marketing grid, in the one
 * part of the product where sequence carries meaning. Derived on read, the same
 * way `PLAN_LIMITS` is a projection rather than a second declaration, so it
 * cannot drift from the prices it sorts by.
 */
export function orderedPlans(): OrderedEntry<PlanId, PlanDetails>[] {
  return (Object.keys(PLANS) as PlanId[])
    .map((id) => ({ id, details: PLANS[id] }))
    .sort((a, b) => a.details.price_cents - b.details.price_cents);
}

export function orderedPacks(): OrderedEntry<PackId, PackDetails>[] {
  return (Object.keys(PACKS) as PackId[])
    .map((id) => ({ id, details: PACKS[id] }))
    .sort((a, b) => a.details.price_cents - b.details.price_cents);
}

/** The plan a surface emphasizes, or `undefined` when none is marked. */
export function featuredPlan(): PlanId | undefined {
  return (Object.keys(PLANS) as PlanId[]).find((id) => PLANS[id].featured);
}

export function packDetails(pack: PackId): PackDetails {
  return PACKS[pack];
}

/** The entitlements a plan grants. Empty for free. */
export function planGrants(plan: PlanId): readonly Entitlement[] {
  return PLANS[plan].grants;
}

export function planHasGrant(plan: PlanId, entitlement: Entitlement): boolean {
  return PLANS[plan].grants.includes(entitlement);
}

/**
 * Whether a plan can be bought. Free is the absence of a subscription, so
 * "subscribing to free" is downgrading — expressed as cancellation, never as a
 * $0 checkout the provider would have to model.
 */
export function isPurchasablePlan(plan: PlanId): boolean {
  return PLANS[plan].price_cents > 0;
}

/** The plan an account falls back to with no active subscription. */
export const DEFAULT_PLAN: PlanId = 'free';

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

/**
 * Per-user usage counter (not PII; keyed on uid).
 *
 * `count` is per-period and resets on the month roll. `credit_balance` is NOT:
 * purchased credits never expire, so it is carried across the roll. Both live on
 * one document so the meter can decide "allowance or credit" inside the single
 * transaction it already runs — two documents would reopen the double-spend race
 * that transaction exists to close.
 */
export const UsageSchema = z.object({
  uid: z.string().min(1),
  plan: PlanIdSchema,
  period: z.string(),
  count: z.int().min(0),
  /**
   * Sources folded into the career record this period (#41).
   *
   * Its own counter on the same document, so the meter still decides everything
   * inside the one transaction it already runs — and so exhausting one allowance
   * cannot touch the other. Defaulted, so a record written before this existed
   * reads as zero and needs no migration.
   */
  source_additions: z.int().min(0).default(0),
  credit_balance: z.int().min(0).default(0),
});
export type Usage = z.infer<typeof UsageSchema>;

/** Where a reservation drew its unit from, so `release` refunds the right bucket. */
export const ReservationSourceSchema = z.enum(['allowance', 'credit']);
export type ReservationSource = z.infer<typeof ReservationSourceSchema>;

export const SubscriptionStatusSchema = z.enum([
  'active',
  'past_due',
  'cancelled',
  'ended',
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

/** The owner-facing subscription summary. Carries no provider reference. */
export const SubscriptionViewSchema = z.object({
  status: SubscriptionStatusSchema,
  current_period_end: z.string().optional(),
  cancel_at_period_end: z.boolean(),
});
export type SubscriptionView = z.infer<typeof SubscriptionViewSchema>;

/** The owner-facing view of plan, remaining quota, credits, and subscription. */
export const UsageViewSchema = z.object({
  plan: PlanIdSchema,
  limit: z.int(),
  used: z.int(),
  remaining: z.int(),
  /** The career-record allowance, reported beside the tailoring one (#41). */
  source_additions_limit: z.int().optional(),
  source_additions_used: z.int().optional(),
  source_additions_remaining: z.int().optional(),
  period: z.string(),
  credits: z.int().min(0),
  subscription: SubscriptionViewSchema.nullable(),
});
export type UsageView = z.infer<typeof UsageViewSchema>;
