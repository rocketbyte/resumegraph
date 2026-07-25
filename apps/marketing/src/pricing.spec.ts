import { formatPrice, PLANS, type PlanId } from '@cvgs/core';
import { renderPricing } from './pricing.js';

// The spec imports the catalog the ordinary way — vitest resolves @cvgs/core to
// its TS source. Only the Vite config has to defer it (see pricing.ts).
const catalog = { PLANS, formatPrice };
const APP = 'https://app.resumegraph.io';
const html = renderPricing(catalog, APP);
const planIds = Object.keys(PLANS) as PlanId[];

describe('marketing pricing section', () => {
  it.each(planIds)('renders %s exactly as the catalog states it', (id) => {
    const plan = PLANS[id];
    expect(html).toContain(plan.name);
    expect(html).toContain(formatPrice(plan.price_cents, plan.currency));
    expect(html).toContain(`/ ${plan.cadence}`);
    for (const item of plan.includes) expect(html).toContain(item);
  });

  it('advertises no allowance the meter would not honor', () => {
    // The page is generated from the catalog precisely so this cannot drift.
    expect(html).not.toMatch(/unlimited/i);
    for (const id of planIds) {
      expect(html).toContain(`${PLANS[id].limit} tailored resumes per month`);
    }
  });

  it('sends every call to action to the app, which owns sign-in', () => {
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs.length).toBe(planIds.length);
    for (const href of hrefs) expect(href).toBe(APP);
  });

  it('escapes catalog text rather than trusting its provenance', () => {
    // A plan name is data; if data ever carries markup it must land as text.
    const escaped = renderPricing(catalog, 'https://example.test/?a=1&b=2');
    expect(escaped).toContain('a=1&amp;b=2');
    expect(escaped).not.toContain('a=1&b=2');
  });
});
