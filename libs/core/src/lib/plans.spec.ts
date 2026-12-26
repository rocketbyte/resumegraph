import {
  cheapestPlanGranting,
  ENTITLEMENTS,
  featuredPlan,
  formatPrice,
  isPurchasablePlan,
  orderedPlans,
  offeredPlans,
  CREDITS,
  creditsAmountCents,
  creditUnitPriceCents,
  moreCreditsForTheSame,
  isValidCreditQuantity,
  termSaving,
  planTerms,
  defaultTerm,
  planGrants,
  planHasGrant,
  planLimit,
  PLANS,
  type Entitlement,
  type PlanId,
  planAllowance,
  rollUsage,
} from './plans.js';
import { hasFalseUnlimitedClaim } from './unlimited-claims.js';

const planIds = Object.keys(PLANS) as PlanId[];

/**
 * Entitlements no shipped feature reads yet. A grant may precede its feature —
 * that is how a pricing decision gets recorded once — but it must not be
 * advertised until something honors it.
 *
 * `template_export` left this list when `resume-template-editor` (#29) started
 * reading it. Empty is the healthy state; an entry here is a debt.
 */
const UNIMPLEMENTED: readonly Entitlement[] = [];

/**
 * The other half of the rule: once a feature honors an entitlement, the plans
 * that grant it have to say so, or the product is charging for something it
 * never mentions. Each honored entitlement names the word its copy must carry.
 */
const HONORED: ReadonlyArray<[Entitlement, RegExp]> = [
  ['template_export', /export your designed|downloads of your designed/i],
];

describe('plan catalog', () => {
  it.each(planIds)(
    '%s advertises exactly the allowance the meter enforces',
    (id) => {
      const plan = PLANS[id];
      /*
       * Found by the NUMBER it opens with, not by a phrase. Matching on
       * "tailored resume" tied the guard to one wording, and it stopped finding
       * the line the day free's read "1 resume tailored to a job posting" —
       * reporting a missing allowance where only the sentence had moved.
       */
      const advertised = plan.includes.find((line) =>
        line.startsWith(`${plan.limit} `),
      );
      expect(advertised).toBeDefined();

      // The card and the cap read the same number, or the product lies about
      // what it sells the moment one of them changes. Asserted as a PREFIX
      // rather than as a whole sentence: pinning the exact wording forced
      // "1 tailored resumes per month" the day the free plan became one, and a
      // guard that can only be satisfied ungrammatically gets edited away.
      expect(advertised!.startsWith(`${plan.limit} `)).toBe(true);

      // It is about resumes, and it agrees with itself about how many.
      expect(advertised).toMatch(/resume/i);
      expect(advertised).toMatch(
        (plan.limit as number) === 1 ? /\bresume\b/ : /\bresumes\b/,
      );
      expect(planLimit(id)).toBe(plan.limit);
    },
  );

  /*
   * Decided by the catalog, not by a list of capped nouns: a line may say
   * "unlimited" only about work whose limit on THAT plan is null. A cover
   * letter is unlimited on Pro and drawn from the allowance on Free, so the
   * same words are true on one card and false on the other.
   */
  it.each(planIds)('%s claims nothing unlimited that is capped', (id) => {
    for (const line of PLANS[id].includes) {
      expect(hasFalseUnlimitedClaim(id, line)).toBe(false);
    }
  });

  it('finds a false unlimited claim, in either language', () => {
    expect(hasFalseUnlimitedClaim('free', 'Unlimited cover letters')).toBe(
      true,
    );
    expect(hasFalseUnlimitedClaim('starter', 'Traducciones ilimitadas')).toBe(
      true,
    );
    for (const id of planIds) {
      for (const line of [
        'Unlimited matched resumes',
        'Unlimited tailored resumes and unlimited cover letters',
        'Currículums adaptados ilimitados',
      ]) {
        expect(hasFalseUnlimitedClaim(id, line)).toBe(true);
      }
    }
  });

  it('limits Pro by resumes only', () => {
    expect(planAllowance('pro', 'run')).toBe(300);
    for (const operation of [
      'cover_letter',
      'translation',
      'source_addition',
      'assessment',
    ] as const) {
      expect(planAllowance('pro', operation)).toBeNull();
    }
  });

  /* The allowance itself is still stated as a number, never as "unlimited". */
  it.each(planIds)('%s states its allowance as a figure', (id) => {
    const advertised = PLANS[id].includes.find((l) =>
      l.startsWith(`${PLANS[id].limit} `),
    );
    expect(advertised).toBeDefined();
    expect(advertised).not.toMatch(/unlimited/i);
  });

  it.each(planIds)('%s grants only known entitlements', (id) => {
    for (const grant of planGrants(id)) {
      expect(ENTITLEMENTS).toContain(grant);
    }
  });

  it.each(planIds)('%s does not advertise what nothing yet honors', (id) => {
    // The inverse of the "no unimplemented feature" rule: the grant is allowed
    // to run ahead of the feature, the marketing copy is not.
    const copy = PLANS[id].includes.join(' ').toLowerCase();
    for (const entitlement of UNIMPLEMENTED) {
      if (!planHasGrant(id, entitlement)) continue;
      expect(copy).not.toContain('template');
      expect(copy).not.toContain('pdf');
      expect(copy).not.toContain('export');
    }
  });

  it.each(planIds)('%s advertises every entitlement it grants', (id) => {
    for (const [entitlement, word] of HONORED) {
      if (!planHasGrant(id, entitlement)) continue;
      expect(PLANS[id].includes.join(' ')).toMatch(word);
    }
  });

  it.each(planIds)(
    '%s does not overclaim the design control it offers',
    (id) => {
      /*
       * Typeface, ink and size come from curated sets and the layout is not
       * editable, so copy implying a free-form designer would be a lie — and one
       * the ATS guarantees depend on not telling.
       */
      const copy = PLANS[id].includes.join(' ').toLowerCase();
      expect(copy).not.toMatch(
        /custom design|design freedom|any font|full control/,
      );
      expect(copy).not.toMatch(/drag|drag-and-drop/);
    },
  );

  it.each(planIds)('%s does not overclaim the export it sells', (id) => {
    // The designer's export is the browser's own print path (#29). The server
    // renderer and the LaTeX project are #30 and #31, and until they ship the
    // copy may not imply them — nor promise a choice of templates while the
    // catalog holds one.
    const copy = PLANS[id].includes.join(' ').toLowerCase();
    expect(copy).not.toMatch(/\bpdf\b/);
    expect(copy).not.toMatch(/latex|overleaf|\.tex\b/);
    expect(copy).not.toMatch(/\d+\+? templates?\b/);
  });

  it.each(planIds)('%s says who it is for', (id) => {
    expect(PLANS[id].tagline.trim().length).toBeGreaterThan(0);
  });

  it.each(planIds)('%s makes no capability claim in its tagline', (id) => {
    /*
     * The honesty rule that governs `includes` has to cover the tagline too, or
     * it is trivially escaped by writing the claim one line higher. The supplied
     * design differentiated the tiers with exactly these words — export formats,
     * "advanced" logic, a letter "suite", beta access — none of which the product
     * has. The tiers differ by allowance, which is true and metered.
     */
    const tagline = PLANS[id].tagline.toLowerCase();
    for (const claim of [
      'unlimited',
      'unrestricted',
      'pdf',
      'docx',
      'export',
      'template',
      'advanced',
      'beta',
      'priority',
      'suite',
    ]) {
      expect(tagline).not.toContain(claim);
    }
  });

  it('emphasizes at most one plan', () => {
    // Two featured plans is not a louder page, it is a page with no answer to
    // "which one should I pick".
    expect(planIds.filter((id) => PLANS[id].featured)).toHaveLength(1);
    expect(featuredPlan()).toBe('pro');
  });

  it('grants template export on the paid tiers and not on free', () => {
    expect(planHasGrant('free', 'template_export')).toBe(false);
    expect(planHasGrant('starter', 'template_export')).toBe(true);
    expect(planHasGrant('pro', 'template_export')).toBe(true);
  });

  it('treats free as the absence of a subscription, not a $0 one', () => {
    expect(isPurchasablePlan('free')).toBe(false);
  });

  it('sells only what is sellable', () => {
    expect(isPurchasablePlan('pro')).toBe(true);
    // Retired: people hold it, nobody new may buy it.
    expect(isPurchasablePlan('starter')).toBe(false);
  });

  it('shows free as a card even though it is never bought', () => {
    // Three different questions: shown, checked out, enforced.
    expect(offeredPlans().map((e) => e.id)).toContain('free');
    expect(isPurchasablePlan('free')).toBe(false);
  });

  it('keeps a retired plan fully enforceable', () => {
    /*
     * The bug this exists to prevent: delete Starter and `planLimit('starter')`
     * stops resolving, so accounts still paying for it silently fall to the free
     * allowance while their subscription keeps renewing.
     */
    expect(planLimit('starter')).toBe(30);
    expect(planGrants('starter')).toContain('template_export');
    expect(orderedPlans().map((e) => e.id)).toContain('starter');
    expect(offeredPlans().map((e) => e.id)).not.toContain('starter');
    expect(isPurchasablePlan('starter')).toBe(false);
  });

  it('offers exactly the two cards the page renders', () => {
    expect(offeredPlans().map((e) => e.id)).toEqual(['free', 'pro']);
  });

  it('prices the paid tier above the free one', () => {
    expect(PLANS.free.price_cents).toBe(0);
    // A bigger allowance for a smaller price would be a pricing bug nobody sees
    // until a customer picks the cheaper one and gets more.
    expect(PLANS.pro.limit).toBeGreaterThan(PLANS.starter.limit);
    expect(PLANS.starter.limit).toBeGreaterThan(PLANS.free.limit);
  });

  it('holds no payment-provider identifier', () => {
    // Provider plan ids are adapter configuration. In the catalog they would put
    // one merchant account's identifiers in the framework-free layer and make
    // sandbox and production need different code.
    //
    // Scanned over string VALUES rather than the serialized object, so the
    // catalog's own field names (`price_cents`) cannot trip a rule that is about
    // what the catalog stores.
    const strings: string[] = [];
    const walk = (value: unknown): void => {
      if (typeof value === 'string') strings.push(value);
      else if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object')
        Object.values(value).forEach(walk);
    };
    walk({ PLANS, CREDITS });

    for (const value of strings) {
      expect(value).not.toMatch(/^P-[A-Z0-9]{10,}$/); // PayPal plan id
      expect(value).not.toMatch(/^(price|prod)_[A-Za-z0-9]{10,}$/); // Stripe
      expect(value).not.toMatch(/paypal|stripe/i);
    }
  });

  it('formats whole prices without cent noise', () => {
    expect(formatPrice(0)).toBe('$0');
    expect(formatPrice(2000)).toBe('$20');
    expect(formatPrice(1950)).toBe('$19.50');
  });
});

describe('catalog ordering', () => {
  it('lists plans cheapest first', () => {
    const prices = orderedPlans().map((e) => e.details.price_cents);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(orderedPlans().map((e) => e.id)).toEqual(['free', 'starter', 'pro']);
  });

  it('lists every plan exactly once', () => {
    const ids = orderedPlans().map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...planIds].sort());
  });

  it('pairs each entry with the details that id addresses', () => {
    for (const { id, details } of orderedPlans()) {
      expect(details).toBe(PLANS[id]);
    }
  });

  it('orders by price, not by the order entries are declared', () => {
    /*
     * The property that matters: the sequence is a function of the prices alone.
     * Declaration order today happens to agree with it, which is exactly why a
     * regression here would be invisible — so assert against a catalog whose
     * declaration order is reversed.
     */
    const reversed = Object.fromEntries(
      Object.entries(PLANS).reverse(),
    ) as typeof PLANS;
    const sorted = (Object.keys(reversed) as PlanId[])
      .map((id) => reversed[id])
      .sort((a, b) => a.price_cents - b.price_cents)
      .map((p) => p.name);
    expect(sorted).toEqual(orderedPlans().map((e) => e.details.name));
  });

  it('lists only offered plans for a pricing surface', () => {
    const prices = offeredPlans().map((e) => e.details.price_cents);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(offeredPlans().every((e) => !e.details.retired)).toBe(true);
  });
});

describe('billing terms', () => {
  it('prices Pro on three terms, cheapest per month on the longest', () => {
    const terms = planTerms('pro');
    expect(terms?.monthly.per_month_cents).toBe(2995);
    expect(terms?.quarterly.per_month_cents).toBe(2395);
    expect(terms?.annual.per_month_cents).toBe(1995);
  });

  it('bills each term for its own span', () => {
    const terms = planTerms('pro');
    expect(terms?.monthly.billed_cents).toBe(2995);
    expect(terms?.quarterly.billed_cents).toBe(7185);
    expect(terms?.annual.billed_cents).toBe(23940);
  });

  it('bills exactly the per-month rate times the months', () => {
    // The two figures the card shows side by side must agree, or the page is
    // quoting a rate the statement will not match.
    for (const [, t] of Object.entries(planTerms('pro') ?? {})) {
      expect(t.billed_cents).toBe(t.per_month_cents * t.months);
    }
  });

  it('marks exactly one default term', () => {
    expect(defaultTerm('pro')).toBe('quarterly');
    expect(planTerms('pro')?.[defaultTerm('pro')!]).toBeDefined();
  });

  it('does not vary the enforced allowance by term', () => {
    // A longer term is a cheaper way to pay for the same plan, not a bigger one.
    // This is what keeps the meter's monthly period out of this entirely.
    expect(planLimit('pro')).toBe(300);
    expect(Object.keys(planTerms('pro') ?? {})).toHaveLength(3);
  });
});

describe('term savings are derived', () => {
  it('computes the quarterly saving rather than storing it', () => {
    const saving = termSaving('pro', 'quarterly');
    // 3 x $29.95 = $89.85 against $68.85 billed.
    expect(saving?.saved_cents).toBe(1800);
    expect(saving?.saved_percent).toBeCloseTo(20.03, 2);
    expect(saving?.billed_cents).toBe(7185);
  });

  it('computes the annual saving', () => {
    const saving = termSaving('pro', 'annual');
    // 12 x $29.95 = $359.40 against $251.40 billed.
    expect(saving?.saved_cents).toBe(12000);
    expect(saving?.saved_percent).toBeCloseTo(33.39, 2);
  });

  it('claims no saving on the monthly term', () => {
    // Zero or negative presented as a discount is the failure mode here.
    expect(termSaving('pro', 'monthly')).toBeNull();
  });

  it('follows a price change with no other edit', () => {
    /*
     * The point of deriving: the reference design prints "SAVE 41.03%" as a
     * literal, which becomes false the next time a price moves, on the one page
     * whose whole job is to be trusted about money.
     */
    const terms = planTerms('pro');
    const atMonthlyRate =
      terms!.monthly.per_month_cents * terms!.quarterly.months;
    expect(termSaving('pro', 'quarterly')!.saved_cents).toBe(
      atMonthlyRate - terms!.quarterly.billed_cents,
    );
  });

  it('stores no saving figure in the catalog', () => {
    expect(JSON.stringify(PLANS)).not.toMatch(/saved|save_|discount|percent/i);
  });
});

describe('on-demand credits', () => {
  it('prices a credit by quantity band, cheaper the more is bought', () => {
    expect(creditUnitPriceCents(10)).toBe(70);
    expect(creditUnitPriceCents(24)).toBe(70);
    expect(creditUnitPriceCents(25)).toBe(60);
    expect(creditUnitPriceCents(60)).toBe(50);
    expect(creditUnitPriceCents(500)).toBe(50);
  });

  it('computes an amount as the band price times the quantity', () => {
    expect(creditsAmountCents(10)).toBe(700);
    expect(creditsAmountCents(25)).toBe(1500);
    expect(creditsAmountCents(60)).toBe(3000);
    expect(creditsAmountCents(100)).toBe(5000);
  });

  it('never charges more for fewer credits', () => {
    // 22 at 70¢ would be $15.40, more than the $15.00 that 25 cost.
    expect(creditsAmountCents(22)).toBe(1500);
    expect(creditsAmountCents(59)).toBe(3000);
    for (let q = CREDITS.min_quantity + 1; q <= CREDITS.max_quantity; q++) {
      expect(creditsAmountCents(q)).toBeGreaterThanOrEqual(
        creditsAmountCents(q - 1),
      );
    }
  });

  it('offers the larger quantity that costs the same', () => {
    expect(moreCreditsForTheSame(22)).toBe(25);
    expect(moreCreditsForTheSame(55)).toBe(60);
    expect(moreCreditsForTheSame(10)).toBeNull();
    expect(moreCreditsForTheSame(30)).toBeNull();
  });

  it('sets a minimum that clears payment processing', () => {
    /*
     * A provider takes roughly $0.49 plus a percentage per transaction, so a
     * single credit sells at a loss. Catalog data, so every surface and
     * the server enforce one number.
     */
    expect(CREDITS.min_quantity).toBe(10);
    expect(creditsAmountCents(CREDITS.min_quantity)).toBeGreaterThan(500);
  });

  it('refuses a quantity outside the range or not whole', () => {
    expect(isValidCreditQuantity(CREDITS.min_quantity)).toBe(true);
    expect(isValidCreditQuantity(CREDITS.max_quantity)).toBe(true);
    expect(isValidCreditQuantity(CREDITS.min_quantity - 1)).toBe(false);
    expect(isValidCreditQuantity(CREDITS.max_quantity + 1)).toBe(false);
    expect(isValidCreditQuantity(12.5)).toBe(false);
    expect(isValidCreditQuantity(Number.NaN)).toBe(false);
  });

  it('carries no cadence and no monthly limit', () => {
    // Credits are not a plan. Sharing a shape would let one be passed where the
    // meter expects the other.
    const credits = CREDITS as unknown as Record<string, unknown>;
    expect(credits['cadence']).toBeUndefined();
    expect(credits['limit']).toBeUndefined();
  });

  it('says plainly what a credit grants and that it does not expire', () => {
    expect(CREDITS.grants).toMatch(/cover letter/i);
    expect(CREDITS.includes.join(' ')).toMatch(/never expires/i);
    expect(CREDITS.includes.join(' ')).toMatch(/after your plan allowance/i);
  });
});

describe('a locked feature names an unlock somebody can buy', () => {
  /*
   * The export gate hard-coded "included from Starter" and linked to
   * `?plan=starter`. Starter was retired from sale, so the one screen with a
   * buyer's undivided attention — they have just made the resume and want to
   * download it — advertised a plan nobody could purchase and sent them to a
   * selection that parses to null.
   *
   * Derived from the catalog now, so retiring a plan cannot leave a paywall
   * pointing at it.
   */
  it.each(ENTITLEMENTS)('%s is unlocked by a plan on sale', (entitlement) => {
    const unlock = cheapestPlanGranting(entitlement);
    expect(unlock).toBeDefined();
    expect(unlock && isPurchasablePlan(unlock.id)).toBe(true);
    expect(unlock && unlock.details.retired).toBe(false);
  });

  it('never names a retired plan', () => {
    for (const entitlement of ENTITLEMENTS) {
      const unlock = cheapestPlanGranting(entitlement);
      expect(unlock?.id).not.toBe('starter');
    }
  });

  /* Cheapest, so the page never upsells past what the feature actually needs. */
  it('names the cheapest plan that grants it', () => {
    const unlock = cheapestPlanGranting('template_export');
    const cheaper = orderedPlans().filter(
      (e) =>
        !e.details.retired &&
        isPurchasablePlan(e.id) &&
        e.details.price_cents < (unlock?.details.price_cents ?? 0),
    );
    for (const entry of cheaper) {
      expect(entry.details.grants).not.toContain('template_export');
    }
  });
});

describe('the catalog reads like a person wrote it', () => {
  /*
   * An em dash splicing two clauses — "Editable templates — you set the type"
   * — is a writing habit, not a sentence. In a bullet it reads as a stapled
   * afterthought, and every line acquiring one made the cards sound machine
   * generated. A bullet that needs two clauses can be two bullets, or a shorter
   * one.
   *
   * Hyphens are untouched: "ATS-safe" is one word doing one job.
   */
  it.each(planIds)('%s uses no dash to splice a clause', (id) => {
    for (const line of PLANS[id].includes) {
      expect(line).not.toMatch(/[—–]/);
    }
    expect(PLANS[id].tagline).not.toMatch(/[—–]/);
  });

  it('the on-demand copy holds to the same rule', () => {
    for (const line of CREDITS.includes) {
      expect(line).not.toMatch(/[—–]/);
    }
    expect(CREDITS.tagline).not.toMatch(/[—–]/);
  });

  /*
   * The product is described by what it DOES. "Never invents experience" makes
   * the reader picture the failure before the feature, and leads with a denial
   * of something they had not yet suspected.
   */
  it.each(planIds)('%s leads with the capability, not the denial', (id) => {
    const copy = PLANS[id].includes.join(' ').toLowerCase();
    expect(copy).not.toMatch(/\binvent/);
    expect(copy).not.toMatch(/\bnever\b/);
  });
});

describe('the month roll', () => {
  const stored = {
    uid: 'u1',
    period: '2026-10',
    count: 1,
    source_additions: 3,
    translations: 2,
    credit_balance: 4,
  };

  it('carries the free grant and credits, and resets the month', () => {
    const rolled = rollUsage(
      'u1',
      { ...stored, plan: 'pro', grant_count: 2, grant_translations: 1 },
      '2026-11',
    );
    expect(rolled).toMatchObject({
      count: 0,
      translations: 0,
      credit_balance: 4,
      grant_count: 2,
      grant_source_additions: 0,
      grant_translations: 1,
    });
  });

  it("seeds a free account's grant from this month's use", () => {
    expect(
      rollUsage('u1', { ...stored, plan: 'free' }, '2026-10'),
    ).toMatchObject({
      grant_count: 1,
      grant_source_additions: 3,
      grant_translations: 2,
    });
  });

  it("does not seed from a paid plan's or an earlier month's use", () => {
    for (const record of [
      rollUsage('u1', { ...stored, plan: 'pro' }, '2026-10'),
      rollUsage('u1', { ...stored, plan: 'free' }, '2026-11'),
    ]) {
      expect(record.grant_count).toBe(0);
    }
  });
});
