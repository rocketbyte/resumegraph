import {
  ENTITLEMENTS,
  formatPrice,
  isPurchasablePlan,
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
 */
const UNIMPLEMENTED: readonly Entitlement[] = ['template_export'];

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
