import { formatPrice, planLimit, PLANS, type PlanId } from './plans.js';

const planIds = Object.keys(PLANS) as PlanId[];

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

  it('formats whole prices without cent noise', () => {
    expect(formatPrice(0)).toBe('$0');
    expect(formatPrice(1900)).toBe('$19');
    expect(formatPrice(1950)).toBe('$19.50');
  });
});
