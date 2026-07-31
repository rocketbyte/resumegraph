import {
  formatPrice,
  orderedPacks,
  orderedPlans,
  PACKS,
  PLANS,
  type PackId,
  type PlanId,
} from '@cvgs/core';
import { FAQ, SITE_URL, STEPS, TRANSFORM } from './content.js';
import {
  renderFaq,
  renderPricing,
  renderSteps,
  renderStructuredData,
  renderTransform,
} from './render.js';

const catalog = { PLANS, PACKS, formatPrice, orderedPlans, orderedPacks };
const APP = 'https://app.resumegraph.io';
const planIds = Object.keys(PLANS) as PlanId[];
const packIds = Object.keys(PACKS) as PackId[];

describe('pricing section', () => {
  const html = renderPricing(catalog, APP);

  it.each(planIds)('renders %s exactly as the catalog states it', (id) => {
    const plan = PLANS[id];
    expect(html).toContain(plan.name);
    expect(html).toContain(formatPrice(plan.price_cents, plan.currency));
    for (const item of plan.includes) expect(html).toContain(item);
  });

  it('advertises no allowance the meter would not honor', () => {
    // Generated from the catalog precisely so this cannot drift.
    expect(html).not.toMatch(/unlimited/i);
    for (const id of planIds) {
      expect(html).toContain(`${PLANS[id].limit} tailored resumes per month`);
    }
  });

  it.each(packIds)('renders the %s pack with what it grants', (id) => {
    const pack = PACKS[id];
    expect(html).toContain(pack.name);
    expect(html).toContain(formatPrice(pack.price_cents, pack.currency));
    for (const item of pack.includes) expect(html).toContain(item);
  });

  it('distinguishes a single charge from a recurring one', () => {
    // The one thing a pricing page must never let a visitor confuse.
    for (const id of planIds) {
      expect(html).toContain(`/ ${PLANS[id].cadence}`);
    }
    expect(html).toContain('one-time payment');
    for (const id of packIds) {
      expect(html).toContain(`data-pack="${id}"`);
      // A pack has no cadence to advertise.
      expect(PACKS[id]).not.toHaveProperty('cadence');
    }
  });

  it('states who each plan is for', () => {
    for (const id of planIds) expect(html).toContain(PLANS[id].tagline);
  });

  it('orders the plans cheapest first, as the catalog does', () => {
    const rendered = [...html.matchAll(/data-plan="([^"]+)"/g)].map(
      (m) => m[1],
    );
    expect(rendered).toEqual(orderedPlans().map((e) => e.id));
  });

  it('emphasizes the plan the catalog features, not one it names itself', () => {
    // Before #26 this renderer hardcoded `id === 'pro'`, so the page and the
    // in-app picker could have emphasized different plans.
    const featured = [
      ...html.matchAll(/class="plan plan--featured"[^>]*data-plan="([^"]+)"/g),
    ].map((m) => m[1]);
    expect(featured).toEqual(
      orderedPlans()
        .filter((e) => e.details.featured)
        .map((e) => e.id),
    );
    expect(html).toContain('Most popular');
  });

  it('sends every CTA to the app for the entry it advertises', () => {
    // The commercial page holds no session, so it cannot start a checkout — but
    // it must not throw away the choice the visitor just made either.
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs).toEqual([
      ...orderedPlans().map((e) => `${APP}/plans?plan=${e.id}`),
      ...orderedPacks().map((e) => `${APP}/plans?pack=${e.id}`),
    ]);
  });

  it('puts nothing but a catalog id in the destination', () => {
    // What makes a plan link safe to share: no visitor, no amount, no tracking.
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      const query = new URLSearchParams(href.split('?')[1] ?? '');
      expect([...query.keys()]).toHaveLength(1);
      expect(['plan', 'pack']).toContain([...query.keys()][0]);
    }
  });
});

describe('escaping', () => {
  it('escapes interpolated text rather than trusting its provenance', () => {
    const html = renderPricing(catalog, 'https://example.test/?a=1&b=2');
    expect(html).toContain('a=1&amp;b=2');
    expect(html).not.toContain('a=1&b=2');
  });
});

describe('FAQ', () => {
  const html = renderFaq();

  it('renders every question as native details markup', () => {
    expect(html.match(/<details/g)).toHaveLength(FAQ.length);
    for (const { q } of FAQ) expect(html).toContain(q.replace(/&/g, '&amp;'));
  });

  it('carries the answers in the markup, not behind script', () => {
    for (const { a } of FAQ) {
      expect(html).toContain(a.slice(0, 40).replace(/&/g, '&amp;'));
    }
  });
});

describe('steps', () => {
  it('numbers each step in order', () => {
    const html = renderSteps();
    STEPS.forEach((step, i) => {
      expect(html).toContain(step.title);
      expect(html).toContain(`>${i + 1}</span>`);
    });
  });
});

describe('before/after comparison', () => {
  const { before, after } = renderTransform();

  it('renders both versions as equal-length lists', () => {
    // Equal counts are what let the two panes share one row grid, so the reveal
    // divider cuts a straight line rather than a ragged one.
    expect(before.match(/<li>/g)).toHaveLength(TRANSFORM.before.length);
    expect(after.match(/<li>/g)).toHaveLength(TRANSFORM.before.length);
  });

  it('carries both versions as text, so it reads without script', () => {
    for (const line of TRANSFORM.before) expect(before).toContain(line);
    for (const line of TRANSFORM.after) expect(after).toContain(line);
  });
});

describe('structured data', () => {
  const tag = renderStructuredData(catalog, APP);
  const json = JSON.parse(
    tag
      .replace(/^<script[^>]*>/, '')
      .replace(/<\/script>$/, '')
      .replace(/\\u003c/g, '<'),
  );
  const [app, faq] = json['@graph'];

  it('describes the product with the canonical URL', () => {
    expect(app['@type']).toBe('SoftwareApplication');
    expect(app.url).toBe(SITE_URL);
  });

  it('offers exactly the catalog’s plans, packs and prices', () => {
    expect(app.offers).toHaveLength(planIds.length + packIds.length);
    const priced = [
      ...planIds.map((id) => PLANS[id]),
      ...packIds.map((id) => PACKS[id]),
    ];
    for (const item of priced) {
      const offer = app.offers.find(
        (o: { name: string }) => o.name === item.name,
      );
      expect(offer.price).toBe((item.price_cents / 100).toFixed(2));
      expect(offer.priceCurrency).toBe(item.currency);
      // A rich result's link lands where the visible card's does.
      expect(offer.url).toMatch(/\/plans\?(plan|pack)=/);
    }
  });

  it('mirrors the visible FAQ so a rich result cannot quote a stale answer', () => {
    expect(faq['@type']).toBe('FAQPage');
    expect(faq.mainEntity).toHaveLength(FAQ.length);
    expect(faq.mainEntity[0].name).toBe(FAQ[0].q);
    expect(faq.mainEntity[0].acceptedAnswer.text).toBe(FAQ[0].a);
  });

  it('cannot break out of the script tag', () => {
    expect(tag).not.toMatch(/<\/script>.*<\/script>/);
    expect(tag.slice(0, -9)).not.toContain('</script');
  });
});
