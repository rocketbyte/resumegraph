import {
  ENTITLEMENTS,
  featuredPlan,
  formatPrice,
  isPurchasablePlan,
  orderedPlans,
  offeredPlans,
  CREDITS,
  creditsAmountCents,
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
} from './plans.js';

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
  ['template_export', /export/i],
];

describe('plan catalog', () => {
  it.each(planIds)(
    '%s advertises exactly the allowance the meter enforces',
    (id) => {
      const plan = PLANS[id];
      const advertised = plan.includes.find((line) =>
        /tailored resumes per month/.test(line),
      );
      // The card and the cap read the same number, or the product lies about
      // what it sells the moment one of them changes.
      expect(advertised).toBe(`${plan.limit} tailored resumes per month`);
      expect(planLimit(id)).toBe(plan.limit);
    },
  );

  it.each(planIds)('%s promises nothing unlimited', (id) => {
    for (const line of PLANS[id].includes) {
      expect(line).not.toMatch(/unlimited/i);
    }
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
    expect(terms?.quarterly.per_month_cents).toBe(2295);
    expect(terms?.annual.per_month_cents).toBe(2095);
  });

  it('bills each term for its own span', () => {
    const terms = planTerms('pro');
    expect(terms?.monthly.billed_cents).toBe(2995);
    expect(terms?.quarterly.billed_cents).toBe(6885);
    expect(terms?.annual.billed_cents).toBe(25140);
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
    expect(planLimit('pro')).toBe(150);
    expect(Object.keys(planTerms('pro') ?? {})).toHaveLength(3);
  });
});

describe('term savings are derived', () => {
  it('computes the quarterly saving rather than storing it', () => {
    const saving = termSaving('pro', 'quarterly');
    // 3 x $29.95 = $89.85 against $68.85 billed.
    expect(saving?.saved_cents).toBe(2100);
    expect(saving?.saved_percent).toBeCloseTo(23.37, 2);
    expect(saving?.billed_cents).toBe(6885);
  });

  it('computes the annual saving', () => {
    const saving = termSaving('pro', 'annual');
    // 12 x $29.95 = $359.40 against $251.40 billed.
    expect(saving?.saved_cents).toBe(10800);
    expect(saving?.saved_percent).toBeCloseTo(30.05, 2);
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
  it('prices one credit at 39 cents', () => {
    expect(CREDITS.unit_price_cents).toBe(39);
  });

  it('computes an amount as unit price times quantity', () => {
    expect(creditsAmountCents(10)).toBe(390);
    expect(creditsAmountCents(50)).toBe(1950);
  });

  it('sets a minimum that clears payment processing', () => {
    /*
     * A provider takes roughly $0.49 plus a percentage per transaction, so a
     * single 39-cent credit sells at a loss. Catalog data, so every surface and
     * the server enforce one number.
     */
    expect(CREDITS.min_quantity).toBe(10);
    expect(creditsAmountCents(CREDITS.min_quantity)).toBeGreaterThan(300);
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
    expect(CREDITS.includes.join(' ')).toMatch(/after your monthly allowance/i);
  });
});
