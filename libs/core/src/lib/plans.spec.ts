import {
  ENTITLEMENTS,
  featuredPlan,
  formatPrice,
  isPurchasablePlan,
  orderedPacks,
  orderedPlans,
  packDetails,
  PACKS,
  planGrants,
  planHasGrant,
  planLimit,
  PLANS,
  type Entitlement,
  type PackId,
  type PlanId,
} from './plans.js';

const planIds = Object.keys(PLANS) as PlanId[];
const packIds = Object.keys(PACKS) as PackId[];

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
    expect(isPurchasablePlan('starter')).toBe(true);
    expect(isPurchasablePlan('pro')).toBe(true);
  });

  it('prices the paid tiers above the free one', () => {
    expect(PLANS.free.price_cents).toBe(0);
    expect(PLANS.starter.price_cents).toBe(2000);
    expect(PLANS.pro.price_cents).toBe(5000);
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
    walk({ PLANS, PACKS });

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

  it('lists packs cheapest first and completely', () => {
    const prices = orderedPacks().map((e) => e.details.price_cents);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect([...orderedPacks().map((e) => e.id)].sort()).toEqual(
      [...packIds].sort(),
    );
  });
});

describe('one-time packs', () => {
  it.each(packIds)('%s grants at least one credit', (id) => {
    expect(packDetails(id).credits).toBeGreaterThan(0);
  });

  it.each(packIds)('%s costs something', (id) => {
    expect(packDetails(id).price_cents).toBeGreaterThan(0);
  });

  it('prices a single resume at $2 for one credit', () => {
    expect(PACKS.single.price_cents).toBe(200);
    expect(PACKS.single.credits).toBe(1);
  });

  it.each(packIds)('%s carries no cadence and no monthly limit', (id) => {
    // A pack is not a plan. Sharing a shape would let one be passed where the
    // meter expects the other.
    const pack = packDetails(id) as unknown as Record<string, unknown>;
    expect(pack['cadence']).toBeUndefined();
    expect(pack['limit']).toBeUndefined();
  });

  it('says plainly that credits do not expire', () => {
    expect(PACKS.single.includes.join(' ')).toMatch(/never expires/i);
  });
});
