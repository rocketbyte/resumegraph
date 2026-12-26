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
/**
 * How long a subscription is paid for up front.
 *
 * A term is HOW a plan is paid for, never WHICH plan it is: the meter reads the
 * plan and is blind to this. Splitting Pro into `pro_monthly`/`pro_quarterly`
 * ids instead would have tripled the surface every `PlanId` consumer handles —
 * `PLAN_LIMITS`, `planLimit`, `planSourceAdditions`, the enforced-plan
 * derivation, `SubscriptionStore.plan` — to express a fact none of them read,
 * and would make "is this the plan I hold?" a question with three answers.
 */
export const BILLING_TERMS = ['monthly', 'quarterly', 'annual'] as const;
export type BillingTerm = (typeof BILLING_TERMS)[number];
export const BillingTermSchema = z.enum(BILLING_TERMS);

/** How many months each term bills for at once. */
export const TERM_MONTHS: Record<BillingTerm, number> = {
  monthly: 1,
  quarterly: 3,
  annual: 12,
};

export interface PlanTerm {
  /** What the buyer sees as the headline rate. */
  per_month_cents: number;
  /** What actually leaves their account, and how often. Never shown alone. */
  billed_cents: number;
  months: number;
}

/*
 * The allowance sentences, built from the numbers the meter enforces. Typed
 * figures are how an allowance change leaves a page advertising the old one;
 * a sentence built from the number cannot disagree with it.
 */
const matchedPerMonth = (n: number) =>
  n === 1
    ? '1 matched resume or cover letter each month'
    : `${n} matched resumes or cover letters each month`;
/* Pro's letters are not drawn from the resumes, so its line counts resumes only. */
const resumesPerMonth = (n: number) => `${n} matched resumes each month`;
const translationsPerMonth = (n: number) =>
  `${n} resume translations each month`;
/* Free's allowances are granted once and kept, so they say so instead. */
const matchedOnce = (n: number) =>
  n === 1
    ? '1 matched resume or cover letter, yours to use any time'
    : `${n} matched resumes or cover letters, yours to use any time`;
const translationsOnce = (n: number) =>
  `${n} resume translations, yours to use any time`;
const assessmentsOnce = (n: number) =>
  `${n} skills assessments, yours to use any time`;

/*
 * What every plan shares, stated once so the plans cannot describe the same
 * feature two ways — and so `planUpgradeFrom` finds them identical and a paid
 * card lists only what it adds.
 */
const COACH =
  'A coach on every resume, to help you show the experience the job asks for';
const MATCH_REPORT =
  'A match report: what the job asks for, and what your resume already shows';
const CAREER_PROFILE =
  'Your career profile, with your whole work history in one place';
const TEMPLATES = 'Every resume template, with unlimited edits';
const PLAIN_TEXT = 'Copy or download your resume as ATS-safe plain text';
/* The job-search tracker (#122–#124): on every plan, never metered. */
const JOB_TRACKER = 'Track every application, interview and reminder, free';
/*
 * Each is true only on a plan whose limit for that work is null, which is what
 * `hasFalseUnlimitedClaim` holds every plan's lines to.
 */
const UNLIMITED_LETTERS = 'Unlimited cover letters';
const UNLIMITED_TRANSLATIONS = 'Unlimited resume translations';
const UNLIMITED_ADDITIONS = 'Unlimited additions to your career profile';
const UNLIMITED_ASSESSMENTS = 'Unlimited skills assessments';
/* `template_export` again: downloading was never counted by the month. */
const UNLIMITED_DOWNLOADS =
  'Unlimited downloads of your designed resumes and cover letters, with no watermark';
/* `template_export`: the designed resume and its cover letters, as files. */
const DESIGNED_EXPORT =
  'Export your designed resume and cover letters, ready to print';

/**
 * Each plan's allowances, stated once for the meter and the copy. Free's are a
 * one-time grant (`renews: false`); the paid plans' come back each month.
 *
 * `null` is no monthly limit. Never a large number instead: a figure behind a
 * page that says unlimited is a limit nobody decided on. `cover_letters` is
 * `'shared'` where a letter draws on the resume allowance.
 */
const FREE = {
  limit: 2,
  source_additions: 5,
  translations: 2,
  assessments: 3,
  cover_letters: 'shared',
} as const;
const STARTER = {
  limit: 30,
  source_additions: 30,
  translations: 50,
  assessments: null,
  cover_letters: 'shared',
} as const;
const PRO = {
  limit: 300,
  source_additions: null,
  translations: null,
  assessments: null,
  cover_letters: null,
} as const;

/**
 * How much of the work a plan may include without a monthly limit one account
 * may do in a day, on every plan (`pro-300-unlimited`, #183). Far above what a
 * person does: it stops a script, not a customer.
 *
 * Catalog data because it is stated beside every "unlimited" as well as
 * enforced, and both read it here. Making resumes has none: it has a monthly
 * limit, usable at any pace.
 */
export const DAILY_SAFETY_LIMITS = {
  /** Translations and career profile additions, each. */
  feature: 25,
  /** More, because resumes have no daily limit and each may need a letter. */
  cover_letter: 40,
  assessment: 10,
  /** Writing a resume again. The first writing is never counted. */
  rewrite: 25,
} as const;

/** What "unlimited" means, said beside the claim wherever a plan is sold. */
export const UNLIMITED_NOTE =
  'Unlimited means no monthly limit. To stop automated use, each feature ' +
  `allows up to ${DAILY_SAFETY_LIMITS.feature} a day, cover letters ` +
  `${DAILY_SAFETY_LIMITS.cover_letter} and assessments ` +
  `${DAILY_SAFETY_LIMITS.assessment}.`;

export const PLANS = {
  free: {
    name: 'Free',
    tagline: 'See what it does before you pay anything.',
    featured: false,
    retired: false,
    price_cents: 0,
    currency: 'USD',
    cadence: 'month',
    renews: false,
    ...FREE,
    grants: [] as readonly Entitlement[],
    includes: [
      /*
       * "or a cover letter", not "and". A letter draws on the SAME allowance
       * as a tailoring — `cover_letters: 'shared'` — so a free account can produce two of either, not two of
       * each. Advertising both would be a promise the meter refuses to keep.
       */
      matchedOnce(FREE.limit),
      COACH,
      MATCH_REPORT,
      /*
       * On every plan. No figure: how many older resumes may be merged in each
       * month is the meter's business (`source_additions`), not a selling point.
       */
      CAREER_PROFILE,
      /*
       * "Unlimited" is true here: editing is not metered. `PUT
       * /runs/:id/presentation` re-presents work the run already paid for.
       */
      TEMPLATES,
      translationsOnce(FREE.translations),
      PLAIN_TEXT,
      JOB_TRACKER,
      assessmentsOnce(FREE.assessments),
    ],
  },
  /*
   * RETIRED FROM SALE, deliberately still here.
   *
   * Deleting it would stop `planLimit('starter')` resolving for accounts that
   * are still paying for it — they would silently fall to the free allowance
   * while their subscription kept renewing. A retired plan stays a complete,
   * fully enforceable catalog entry that simply cannot be bought.
   */
  starter: {
    name: 'Starter',
    tagline: 'Perfect for a focused job search.',
    featured: false,
    retired: true,
    price_cents: 2000,
    currency: 'USD',
    cadence: 'month',
    renews: true,
    ...STARTER,
    grants: ['template_export'] as readonly Entitlement[],
    includes: [
      matchedPerMonth(STARTER.limit),
      COACH,
      MATCH_REPORT,
      CAREER_PROFILE,
      TEMPLATES,
      translationsPerMonth(STARTER.translations),
      DESIGNED_EXPORT,
      PLAIN_TEXT,
      JOB_TRACKER,
      UNLIMITED_ASSESSMENTS,
    ],
  },
  pro: {
    name: 'Pro',
    tagline: 'For people applying every week.',
    featured: true,
    retired: false,
    /*
     * The default term's per-month rate. Ordering and every "from" price read
     * this, so selecting a different term on a surface cannot reorder the
     * catalog underneath the buyer.
     */
    price_cents: 2395,
    currency: 'USD',
    cadence: 'month',
    renews: true,
    /*
     * The allowance does NOT vary by term. A longer term is a cheaper way to pay
     * for the same plan, not a bigger one — which is what keeps the meter's
     * monthly period untouched by any of this.
     */
    terms: {
      monthly: { per_month_cents: 2995, billed_cents: 2995, months: 1 },
      quarterly: { per_month_cents: 2395, billed_cents: 7185, months: 3 },
      annual: { per_month_cents: 1995, billed_cents: 23940, months: 12 },
    } as Record<BillingTerm, PlanTerm>,
    default_term: 'quarterly' as BillingTerm,
    ...PRO,
    grants: ['template_export'] as readonly Entitlement[],
    includes: [
      /* The one limit first, then what has none, then what Free has too. */
      resumesPerMonth(PRO.limit),
      UNLIMITED_LETTERS,
      UNLIMITED_TRANSLATIONS,
      UNLIMITED_ADDITIONS,
      UNLIMITED_ASSESSMENTS,
      UNLIMITED_DOWNLOADS,
      COACH,
      MATCH_REPORT,
      CAREER_PROFILE,
      TEMPLATES,
      PLAIN_TEXT,
      JOB_TRACKER,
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
/**
 * The name the buyer is paying, as the provider should display it.
 *
 * Sent to the provider so its own hosted pages identify the merchant. Without
 * it a buyer reaches a card form that never says who is being charged, which is
 * indistinguishable from a phishing page and is abandoned like one.
 *
 * Lives in the catalog because it is product identity, not adapter
 * configuration — the same string names the merchant at the provider and the
 * product it created there.
 */
export const BRAND_NAME = 'Resume Graph';

export const CREDITS = {
  name: 'Pay as you go',
  /*
   * The objection this answers, in the buyer's own words: "I only need one
   * resume." Lives in the catalog rather than in a component because both the
   * marketing page and the app render this card, and one product should not
   * describe itself two ways.
   */
  tagline: 'One job to apply for, not a habit to commit to.',
  /**
   * The unit price by quantity, cheaper the more is bought (`pricing-revision`,
   * #101). A buyer still names a number rather than picking a bundle; the band
   * only decides what each credit costs. Ascending by `from`, the first band
   * starting at `min_quantity`.
   */
  bands: [
    { from: 10, unit_price_cents: 70 },
    { from: 25, unit_price_cents: 60 },
    { from: 60, unit_price_cents: 50 },
  ],
  currency: 'USD',
  /**
   * A buyer names a number; they do not pick from bundles we guessed at. So this
   * is a range, not a table — a slider cannot select from a table without
   * inventing entries for the values it can already express.
   */
  min_quantity: 10,
  max_quantity: 500,
  /** What one credit buys. Bound by the same honesty rule as `includes`. */
  grants: 'One matched resume and its cover letter',
  includes: [
    'One matched resume and its cover letter, per credit',
    'Used only after your plan allowance runs out',
    'Never expires',
  ],
} as const;

/**
 * The smallest purchase that clears payment processing.
 *
 * A provider takes roughly $0.49 plus a percentage per transaction, so a single
 * credit sells at a loss. This is catalog data rather than a floor in the
 * slider so that every surface, the intent parser and the server enforce one
 * number — and so moving it is one line.
 */
export const MIN_CREDIT_QUANTITY = CREDITS.min_quantity;

/** The band a quantity falls in: the last one it has reached. */
function creditBand(quantity: number): (typeof CREDITS.bands)[number] {
  const bands = CREDITS.bands;
  let band: (typeof CREDITS.bands)[number] = bands[0];
  for (const b of bands) if (quantity >= b.from) band = b;
  return band;
}

/** What one credit costs when this many are bought. */
export function creditUnitPriceCents(quantity: number): number {
  return creditBand(quantity).unit_price_cents;
}

/**
 * What a quantity of credits costs. The only place this arithmetic lives.
 *
 * The band's unit price times the quantity, but never more than a larger
 * quantity costs: 22 credits at the first band's price would cost more than
 * the 25 the next band starts at, so they cost what the 25 cost.
 */
export function creditsAmountCents(quantity: number): number {
  let amount = quantity * creditUnitPriceCents(quantity);
  for (const b of CREDITS.bands) {
    if (b.from > quantity)
      amount = Math.min(amount, b.from * b.unit_price_cents);
  }
  return amount;
}

/**
 * The most credits the same money buys, when that is more than `quantity`:
 * the start of a later band that costs no more. `null` when none does.
 */
export function moreCreditsForTheSame(quantity: number): number | null {
  const amount = creditsAmountCents(quantity);
  let best: number | null = null;
  for (const b of CREDITS.bands) {
    if (
      b.from > quantity &&
      b.from <= CREDITS.max_quantity &&
      creditsAmountCents(b.from) <= amount
    ) {
      best = b.from;
    }
  }
  return best;
}

/** Whether a quantity may be bought. Integer, and inside the catalog's range. */
export function isValidCreditQuantity(quantity: number): boolean {
  return (
    Number.isInteger(quantity) &&
    quantity >= CREDITS.min_quantity &&
    quantity <= CREDITS.max_quantity
  );
}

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
 * How many resumes a plan may fold into the career record each month, or null
 * when it sets no limit.
 *
 * Deliberately NOT the tailoring allowance (`profile-ingestion`, #41). A plan
 * that advertises "30 matched resumes" and quietly spends one of them on an
 * upload has made its own advertisement false — the specific failure that
 * `payments-checkout` (#25) and `web-account-settings` (#21) were both written to
 * avoid, since `includes` may only name capabilities that really ship.
 *
 * Free is set so that onboarding — one document plus a few resumes the candidate
 * already made here — completes inside it. A candidate who cannot build a record
 * cannot evaluate the product.
 */
export function planSourceAdditions(plan: PlanId): number | null {
  return PLANS[plan].source_additions;
}

/**
 * Resume translations a plan includes each month (#100), or null when it sets
 * no limit.
 *
 * Its own allowance for the same reason `source_additions` is one: a plan that
 * advertises a number of tailored resumes must deliver that number however many
 * languages the candidate reads them in. Only a translation that calls the
 * model draws on it — switching to a saved language is free.
 */
export function planTranslations(plan: PlanId): number | null {
  return PLANS[plan].translations;
}

/**
 * Skills assessments a plan includes (#149), or null when it sets no cap.
 *
 * Its own allowance, and one credits never pay for: a credit buys a matched
 * resume and its letter. Null rather than a large number, because a figure
 * behind a page that says unlimited is a limit nobody decided on.
 */
export function planAssessments(plan: PlanId): number | null {
  return PLANS[plan].assessments;
}

/** Which metered operation a reservation is for. */
export const METERED_OPERATIONS = [
  'run',
  'source_addition',
  'translation',
  'assessment',
  'cover_letter',
] as const;
export type MeteredOperation = (typeof METERED_OPERATIONS)[number];
export const MeteredOperationSchema = z.enum(METERED_OPERATIONS);

/**
 * The allowance one unit of `operation` draws on: its own, except a cover
 * letter on a plan whose letters share the resumes.
 */
export function allowanceDrawn(
  plan: PlanId,
  operation: MeteredOperation,
): MeteredOperation {
  return operation === 'cover_letter' && PLANS[plan].cover_letters === 'shared'
    ? 'run'
    : operation;
}

/**
 * The allowance for one operation on one plan: monthly, or once for Free.
 * Null is no limit.
 */
export function planAllowance(
  plan: PlanId,
  operation: MeteredOperation,
): number | null {
  switch (allowanceDrawn(plan, operation)) {
    case 'run':
      return planLimit(plan);
    case 'translation':
      return planTranslations(plan);
    case 'assessment':
      return planAssessments(plan);
    case 'source_addition':
      return planSourceAdditions(plan);
    case 'cover_letter':
      return null;
  }
}

/** What a plan includes with no monthly limit, in catalog order. */
export function unlimitedWork(plan: PlanId): MeteredOperation[] {
  return METERED_OPERATIONS.filter(
    (operation) => planAllowance(plan, operation) === null,
  );
}

/**
 * Whether a plan's allowances come back each month. Free's do not: they are a
 * grant the account draws on once, counted for its whole life.
 */
export function planRenews(plan: PlanId): boolean {
  return PLANS[plan].renews;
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

/**
 * The plans a surface may SHOW, as opposed to the plans the meter may enforce.
 *
 * Three different questions, and conflating them is where grandfathering breaks:
 *
 * - shown on a pricing surface — every plan not retired, INCLUDING free, which
 *   is a card a buyer must be able to read even though it is never bought;
 * - checked out — `isPurchasablePlan`, which is narrower: not retired AND
 *   actually priced;
 * - enforced — `planLimit` and friends, which answer for EVERY entry including
 *   retired ones, because people are still paying for those.
 */
export function offeredPlans(): OrderedEntry<PlanId, PlanDetails>[] {
  return orderedPlans().filter((e) => !e.details.retired);
}

/** The terms a plan offers, cheapest per-month first. */
export function orderedTerms(
  plan: PlanId,
): { term: BillingTerm; details: PlanTerm }[] {
  const terms = planTerms(plan);
  if (!terms) return [];
  return BILLING_TERMS.filter((t) => terms[t])
    .map((term) => ({ term, details: terms[term] }))
    .sort((a, b) => b.details.per_month_cents - a.details.per_month_cents);
}

/** A plan's billing terms, or `undefined` for one that is not sold by term. */
export function planTerms(
  plan: PlanId,
): Record<BillingTerm, PlanTerm> | undefined {
  return 'terms' in PLANS[plan]
    ? (PLANS[plan] as { terms: Record<BillingTerm, PlanTerm> }).terms
    : undefined;
}

/** The term a surface pre-selects. */
export function defaultTerm(plan: PlanId): BillingTerm | undefined {
  return 'default_term' in PLANS[plan]
    ? (PLANS[plan] as { default_term: BillingTerm }).default_term
    : undefined;
}

export interface TermSaving {
  billed_cents: number;
  saved_cents: number;
  saved_percent: number;
}

/**
 * What a term saves against paying monthly for the same span.
 *
 * DERIVED, never stored. The reference design this was modelled on prints
 * "SAVE 41.03%" as a typed string, which becomes false on the next price change
 * — on the one page whose entire job is to be trusted about money — and nothing
 * fails when it does.
 *
 * Returns `null` when the term is not actually cheaper, so a zero or negative
 * "discount" can never reach a surface.
 */
export function termSaving(plan: PlanId, term: BillingTerm): TermSaving | null {
  const terms = planTerms(plan);
  const chosen = terms?.[term];
  const monthly = terms?.monthly;
  if (!chosen || !monthly) return null;

  const atMonthlyRate = monthly.per_month_cents * chosen.months;
  const saved = atMonthlyRate - chosen.billed_cents;
  if (saved <= 0) return null;

  return {
    billed_cents: chosen.billed_cents,
    saved_cents: saved,
    saved_percent: (saved / atMonthlyRate) * 100,
  };
}

/**
 * The monthly volume above which a plan costs less than buying that many
 * credits outright.
 *
 * The page states this in both directions. Below the line on-demand really is
 * cheaper, and a product whose central promise is that it never invents
 * anything about your history cannot quietly take the larger number.
 */
export function creditBreakEvenQuantity(
  plan: PlanId,
  term: BillingTerm,
): number | null {
  const chosen = planTerms(plan)?.[term];
  if (!chosen) return null;
  for (let q = CREDITS.min_quantity; q <= CREDITS.max_quantity; q++) {
    if (creditsAmountCents(q) >= chosen.per_month_cents) return q;
  }
  return null;
}

/** The plan a surface emphasizes, or `undefined` when none is marked. */
export function featuredPlan(): PlanId | undefined {
  return (Object.keys(PLANS) as PlanId[]).find((id) => PLANS[id].featured);
}

/** The entitlements a plan grants. Empty for free. */
export function planGrants(plan: PlanId): readonly Entitlement[] {
  return PLANS[plan].grants;
}

export function planHasGrant(plan: PlanId, entitlement: Entitlement): boolean {
  return PLANS[plan].grants.includes(entitlement);
}

/**
 * What a plan ADDS over the next cheaper one on sale.
 *
 * Exists because a column of near-identical bullets is not a comparison. Four
 * of Pro's seven lines are word-for-word Free's, so a shopper reading two full
 * lists has to diff them to find the three that differ — and most will not.
 * Naming the cheaper plan once and listing only the difference is the same
 * information with the work already done.
 *
 * Order within the addition is preserved from the catalog, so a plan controls
 * what it leads with by controlling its own `includes`.
 *
 * Undefined for the cheapest plan on sale, which adds nothing to anything and
 * must render its list in full.
 */
export function planUpgradeFrom(
  plan: PlanId,
): { from: PlanDetails; adds: readonly string[] } | undefined {
  const sellable = orderedPlans().filter((entry) => !entry.details.retired);
  const index = sellable.findIndex((entry) => entry.id === plan);
  if (index <= 0) return undefined;

  const previous = sellable[index - 1].details;
  /*
   * Widened to `string` on purpose: the catalog is `as const`, so each plan's
   * `includes` is a tuple of literal types and `.includes()` would only accept
   * a line the CHEAPER plan already lists — which is the exact opposite of the
   * question being asked here.
   */
  const carried: readonly string[] = previous.includes;
  const adds = PLANS[plan].includes.filter((line) => !carried.includes(line));
  /*
   * A plan that adds nothing is a catalog mistake, not a card to render as
   * empty — the caller falls back to the full list and the difference shows up
   * as a duplicate rather than as a blank.
   */
  return adds.length > 0 ? { from: previous, adds } : undefined;
}

/**
 * The cheapest plan a visitor could actually BUY that grants an entitlement.
 *
 * Exists because a locked feature has to name its unlock, and naming it by hand
 * is how a paywall comes to advertise a plan nobody can purchase: the export
 * gate said "included from Starter" and linked to `?plan=starter` long after
 * Starter was retired from sale, so the one screen with a buyer's full
 * attention sent them to a selection that resolves to nothing.
 *
 * Derived from the OFFERED list, which excludes retired plans, and returns the
 * first match because that list is price-ascending. Undefined when nothing
 * sellable grants it — a state a caller must render as "unavailable" rather
 * than as a sale.
 */
export function cheapestPlanGranting(
  entitlement: Entitlement,
): { id: PlanId; details: PlanDetails } | undefined {
  return orderedPlans()
    .filter((entry) => !entry.details.retired && isPurchasablePlan(entry.id))
    .find((entry) => entry.details.grants.includes(entitlement));
}

/**
 * Whether a plan can be bought — SELLABLE, not merely priced.
 *
 * Free is the absence of a subscription, so "subscribing to free" is
 * downgrading, expressed as cancellation rather than a $0 checkout the provider
 * would have to model — yet it is still SHOWN, via `offeredPlans`. Starter is
 * priced and enforced but retired: people hold it, nobody new may buy it.
 *
 * Note what this deliberately does NOT gate — `planLimit`,
 * `planSourceAdditions` and `planGrants` answer for every entry in the catalog,
 * retired or not, which is what keeps a grandfathered subscriber on the
 * allowance they are paying for.
 */
export function isPurchasablePlan(plan: PlanId): boolean {
  return !PLANS[plan].retired && PLANS[plan].price_cents > 0;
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
  /** Model translations this period (#100). Defaulted, like the counter above. */
  translations: z.int().min(0).default(0),
  /** Graded assessments this period (#149). Defaulted, like the counters above. */
  assessments: z.int().min(0).default(0),
  /**
   * Letters written this period on a plan that does not limit them (#183).
   * Counted so real use can be read; a letter that draws on the resumes is in
   * `count`. Defaulted, like the counters above.
   */
  cover_letters: z.int().min(0).default(0),
  credit_balance: z.int().min(0).default(0),
  /**
   * What the account has drawn from Free's one-time grant, ever. Carried
   * across the month roll like `credit_balance`, and across every plan change,
   * so the grant never renews and a downgrade hands nothing back.
   */
  grant_count: z.int().min(0).default(0),
  grant_source_additions: z.int().min(0).default(0),
  grant_translations: z.int().min(0).default(0),
  grant_assessments: z.int().min(0).default(0),
});
export type Usage = z.infer<typeof UsageSchema>;

type Counted = Pick<
  Usage,
  | 'count'
  | 'source_additions'
  | 'translations'
  | 'assessments'
  | 'cover_letters'
>;

/** The counters a plan is enforced against: the month's, or Free's grant. */
export function allowanceUsed(plan: PlanId, usage: Usage): Counted {
  return planRenews(plan)
    ? {
        count: usage.count,
        source_additions: usage.source_additions ?? 0,
        translations: usage.translations ?? 0,
        assessments: usage.assessments ?? 0,
        cover_letters: usage.cover_letters ?? 0,
      }
    : {
        count: usage.grant_count ?? 0,
        source_additions: usage.grant_source_additions ?? 0,
        translations: usage.grant_translations ?? 0,
        assessments: usage.grant_assessments ?? 0,
        cover_letters: usage.cover_letters ?? 0,
      };
}

/**
 * A stored usage record as of `period` — the one month-roll rule, for every
 * store that holds the counter.
 *
 * The roll resets the month's counters and carries `credit_balance` and the
 * grant counters. A record written before the grant was counted has none; a
 * free account's is seeded from this month's use, so nobody receives a fresh
 * grant when it starts being counted.
 *
 * `plan` is carried only as a cache: the meter overwrites it from the
 * subscription record on every reserve.
 */
export function rollUsage(
  uid: string,
  existing: Partial<Usage> | undefined,
  period: string,
): Usage {
  const current = existing?.period === period;
  const grant =
    existing?.grant_count !== undefined
      ? {
          grant_count: existing.grant_count,
          grant_source_additions: existing.grant_source_additions ?? 0,
          grant_translations: existing.grant_translations ?? 0,
          grant_assessments: existing.grant_assessments ?? 0,
        }
      : current && existing?.plan === 'free'
        ? {
            grant_count: existing.count ?? 0,
            grant_source_additions: existing.source_additions ?? 0,
            grant_translations: existing.translations ?? 0,
            grant_assessments: existing.assessments ?? 0,
          }
        : {
            grant_count: 0,
            grant_source_additions: 0,
            grant_translations: 0,
            grant_assessments: 0,
          };
  const credit_balance = existing?.credit_balance ?? 0;
  if (existing && current)
    return { ...(existing as Usage), credit_balance, ...grant };
  return {
    uid,
    plan: existing?.plan ?? DEFAULT_PLAN,
    period,
    count: 0,
    source_additions: 0,
    translations: 0,
    assessments: 0,
    cover_letters: 0,
    credit_balance,
    ...grant,
  };
}

/**
 * Where a reservation drew its unit from, so `release` refunds the right
 * bucket. `included`: a cover letter that came with the credit its resume was
 * bought with (#183); it draws nothing.
 */
export const ReservationSourceSchema = z.enum([
  'allowance',
  'grant',
  'credit',
  'included',
]);
export type ReservationSource = z.infer<typeof ReservationSourceSchema>;

/**
 * `past_due`: a charge failed and the provider is retrying — the plan holds.
 * `cancelled`: cancellation pending — the plan holds until the period end.
 * `suspended`: the provider stopped charging — free until recovered.
 * `ended`: terminal.
 */
export const SubscriptionStatusSchema = z.enum([
  'active',
  'past_due',
  'cancelled',
  'suspended',
  'ended',
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

/**
 * The `provider` of a plan granted by an operator rather than bought.
 *
 * Nobody is billed for it and no provider holds it, so there is nothing to
 * switch, cancel or renew there — its `provider_subscription_id` names no
 * provider object, and passing it to one fails.
 */
export const MANUAL_PROVIDER = 'manual';

/** A switch approved for the next cycle. */
export const PendingTermSchema = z.object({
  term: BillingTermSchema,
  /** ISO-8601 — the renewal it takes effect at, when known. */
  effective_at: z.string().optional(),
});
export type PendingTerm = z.infer<typeof PendingTermSchema>;

/** The owner-facing subscription summary. Carries no provider reference. */
export const SubscriptionViewSchema = z.object({
  status: SubscriptionStatusSchema,
  /**
   * How the plan is paid for, so the account screen can state the amount that
   * will actually appear on a statement rather than a per-month rate nobody is
   * charged. Absent on records written before terms existed — they are monthly.
   */
  term: BillingTermSchema.optional(),
  current_period_end: z.string().optional(),
  cancel_at_period_end: z.boolean(),
  /**
   * Granted by hand and billed by nobody. Such a plan has no billed amount,
   * no renewal, and nothing to switch or cancel at a provider, so the screens
   * say it is complimentary instead of offering those.
   */
  complimentary: z.boolean().optional(),
  pending_term: PendingTermSchema.optional(),
  /** When the provider retries a failed charge, while `past_due`. */
  payment_retry_at: z.string().optional(),
  /** Increments on every change, so a client can tell a new state from a refetch. */
  revision: z.int().min(0).optional(),
});
export type SubscriptionView = z.infer<typeof SubscriptionViewSchema>;

/** The owner-facing view of plan, remaining quota, credits, and subscription. */
export const UsageViewSchema = z.object({
  plan: PlanIdSchema,
  limit: z.int(),
  used: z.int(),
  remaining: z.int(),
  /*
   * For each allowance below, a null limit is a plan that sets none: the used
   * count is still reported, and there is no remaining figure.
   */
  /** The career-record allowance, reported beside the tailoring one (#41). */
  source_additions_limit: z.int().nullable().optional(),
  source_additions_used: z.int().optional(),
  source_additions_remaining: z.int().optional(),
  /** The translation allowance (#100). */
  translations_limit: z.int().nullable().optional(),
  translations_used: z.int().optional(),
  translations_remaining: z.int().optional(),
  /** The assessment allowance (#149). */
  assessments_limit: z.int().nullable().optional(),
  assessments_used: z.int().optional(),
  assessments_remaining: z.int().optional(),
  /** Cover letters (#183). Absent where a letter draws on the resumes. */
  cover_letters_limit: z.null().optional(),
  cover_letters_used: z.int().optional(),
  period: z.string(),
  /**
   * Whether the allowance comes back next month: false on Free (a one-time
   * grant) and on a cancelled plan. Absent from older servers: read as the
   * plan's own `renews`.
   */
  renews: z.boolean().optional(),
  /** True once a cancelled plan's allowance is over: only credits remain. */
  allowance_ended: z.boolean().optional(),
  credits: z.int().min(0),
  subscription: SubscriptionViewSchema.nullable(),
  /**
   * Present only for a guest (#117): what they may still do. Yes or no, never
   * a count — a guest is not shown a quota, only told when something needs an
   * account.
   */
  guest: z.object({ tailor: z.boolean(), blank: z.boolean() }).optional(),
});
export type UsageView = z.infer<typeof UsageViewSchema>;
