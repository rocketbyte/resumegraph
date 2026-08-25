import { readFileSync } from 'node:fs';
import {
  BILLING_TERMS,
  CREDITS,
  defaultTerm,
  formatPrice,
  offeredPlans,
  orderedTerms,
  PLANS,
  planTerms,
  termSaving,
  type PlanId,
} from '@cvgs/core';
import { faqEntries, SITE_URL, STEPS, TRANSFORM } from './content.js';
import {
  renderFaq,
  renderPricing,
  renderSteps,
  renderStructuredData,
  renderTransform,
} from './render.js';

const catalog = {
  PLANS,
  CREDITS,
  formatPrice,
  offeredPlans,
  orderedTerms,
  defaultTerm,
  termSaving,
};
const APP = 'https://app.resumegraph.io';
/*
 * Built from the same catalog the renderers are handed, so the allowance the
 * copy quotes is the one the catalog states — these assertions cannot pass
 * against a hard-coded number.
 */
const FAQ = faqEntries(catalog.PLANS.free.limit);

/** What may be advertised — which is NOT every entry in the catalog. */
const offered = offeredPlans();
const planIds = offered.map((e) => e.id);
const retired = (Object.keys(PLANS) as PlanId[]).filter(
  (id) => !planIds.includes(id),
);

describe('pricing section', () => {
  const html = renderPricing(catalog, APP);
  /*
   * What a READER sees, with the markup taken out.
   *
   * The catalog's promises are asserted against this rather than against the
   * raw HTML: a figure is emphasised inside its line, so
   * "150 tailored resumes per month" is delivered as
   * `<strong>150</strong> tailored…` and no longer appears as one run of bytes
   * — while still reading exactly as the catalog wrote it.
   *
   * Stripping tags keeps the guard pointed at the promise instead of at the
   * encoding, which is what it was always meant to check.
   */
  const text = html.replace(/<[^>]+>/g, '');

  it.each(planIds)('renders %s exactly as the catalog states it', (id) => {
    const plan = PLANS[id];
    expect(text).toContain(plan.name);
    for (const item of plan.includes) expect(text).toContain(item);
  });

  /*
   * The grandfathering rule, from the page's side: a plan people still hold and
   * still pay for must not be advertised to somebody who could then try to buy
   * it. The meter's side of the same rule is asserted in `libs/core`.
   */
  it('advertises no plan that has been retired from sale', () => {
    expect(retired.length).toBeGreaterThan(0);
    for (const id of retired) {
      expect(html).not.toContain(`data-plan="${id}"`);
      expect(html).not.toContain(PLANS[id].tagline);
    }
  });

  it('prices each plan at its default term, per month AND billed', () => {
    for (const id of planIds) {
      const term = defaultTerm(id);
      if (!term) continue;
      const details = planTerms(id)?.[term];
      expect(details).toBeTruthy();
      expect(html).toContain(formatPrice(details!.per_month_cents));
      // The figure that appears on a statement is on the card, not implied.
      expect(html).toContain(
        `${formatPrice(details!.billed_cents)} billed every ${details!.months} months`,
      );
    }
  });

  it('offers every term as a control the visitor can actually use', () => {
    for (const id of planIds) {
      const term = defaultTerm(id);
      if (!term) continue;
      for (const { term: t } of orderedTerms(id)) {
        // A radio per term — a control that works with no script at all.
        expect(html).toContain(`value="${t}"`);
      }
      // The catalog's default is the one pre-selected.
      expect(html).toContain(`value="${term}"${' checked'}`);
    }
  });

  it('states per-month and billed for every term, not just the default', () => {
    for (const id of planIds) {
      if (!defaultTerm(id)) continue;
      for (const { details } of orderedTerms(id)) {
        expect(html).toContain(formatPrice(details.per_month_cents));
        // Hidden behind a tab is still on the page, and still has to be honest.
        expect(html).toContain(
          `${formatPrice(details.billed_cents)} billed every ${
            details.months === 1 ? 'month' : `${details.months} months`
          }`,
        );
      }
    }
  });

  it('gives every term its own call to action', () => {
    for (const id of planIds) {
      if (!defaultTerm(id)) continue;
      for (const { term } of orderedTerms(id)) {
        // The term chosen here survives the trip into the app.
        expect(html).toContain(`/plans?plan=${id}&amp;term=${term}`);
      }
    }
  });

  it('computes every saving from the catalog rather than quoting one', () => {
    for (const id of planIds) {
      if (!defaultTerm(id)) continue;
      for (const { term } of orderedTerms(id)) {
        const saving = termSaving(id, term);
        // Monthly is the baseline and correctly has none — no zero "discount".
        if (!saving) continue;
        expect(html).toContain(
          `Saves ${formatPrice(saving.saved_cents)} (${saving.saved_percent.toFixed(0)}%)`,
        );
      }
    }
  });

  it('advertises no allowance the meter would not honor', () => {
    // Generated from the catalog precisely so this cannot drift.
    /*
     * Same narrowing as the catalog's own guard: no unlimited claim about a
     * CAPPED thing. Editing is deliberately unmetered, so a line saying so is a
     * fact. Asserted per list item, because the rendered text runs items
     * together and would otherwise read a claim across two of them.
     */
    for (const item of html.match(/<li>[\s\S]*?<\/li>/g) ?? []) {
      const line = item.replace(/<[^>]+>/g, ' ');
      if (!/unlimited/i.test(line)) continue;
      expect(line).not.toMatch(
        /tailored resume|cover letter|global resume|per month|each month|a month/i,
      );
    }
    for (const id of planIds) {
      /*
       * The NUMBER has to match the cap; the sentence around it is the
       * catalog's to word. Pinning the whole phrase here meant the page could
       * not say "1 tailored resume" without failing its own honesty test.
       */
      const advertised = PLANS[id].includes.find((line) =>
        line.startsWith(`${PLANS[id].limit} `),
      );
      expect(advertised).toBeDefined();
      expect(advertised!.startsWith(`${PLANS[id].limit} `)).toBe(true);
      expect(text).toContain(advertised);
    }
  });

  it('states the unit price and what one credit grants', () => {
    expect(html).toContain(CREDITS.name);
    expect(html).toContain(formatPrice(CREDITS.unit_price_cents));
    for (const item of CREDITS.includes) expect(html).toContain(item);
    // The minimum is stated where a buyer meets it, not enforced in silence.
    expect(html).toContain(`from ${CREDITS.min_quantity} up`);
  });

  it('offers no control that needs a script to work', () => {
    // The term tabs are radios revealed by CSS, so they work with scripting
    // disabled. What must never appear is a control whose value only a script
    // could compute — the quantity slider is the one this page cannot have.
    expect(html).not.toContain('type="range"');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onclick');
  });

  it('distinguishes a single charge from a recurring one', () => {
    // The one thing a pricing page must never let a visitor confuse.
    expect(html).toContain('per resume');
    expect(html).toContain('You pay once.');
    expect(html).toContain('data-credits="unit"');
  });

  it('states who each plan is for', () => {
    for (const id of planIds) expect(html).toContain(PLANS[id].tagline);
  });

  it('orders the plans cheapest first, as the catalog does', () => {
    const rendered = [...html.matchAll(/data-plan="([^"]+)"/g)].map(
      (m) => m[1],
    );
    expect(rendered).toEqual(planIds);
  });

  it('emphasizes the plan the catalog features, not one it names itself', () => {
    // Before #26 this renderer hardcoded `id === 'pro'`, so the page and the
    // in-app picker could have emphasized different plans.
    const featured = [
      ...html.matchAll(/class="plan plan--featured"[^>]*data-plan="([^"]+)"/g),
    ].map((m) => m[1]);
    expect(featured).toEqual(
      offered.filter((e) => e.details.featured).map((e) => e.id),
    );
    expect(html).toContain('Most popular');
  });

  it('sends every CTA to the plans page for the entry it advertises', () => {
    // The commercial page holds no session, so it cannot start a checkout — but
    // it must not throw away the choice the visitor just made either. A plan
    // sold by term contributes one destination per term, each naming its own.
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs).toEqual([
      ...offered.flatMap(({ id }) => {
        const terms = orderedTerms(id);
        return terms.length
          ? terms.map((t) => `${APP}/plans?plan=${id}&amp;term=${t.term}`)
          : [`${APP}/plans?plan=${id}`];
      }),
      `${APP}/plans?credits=${CREDITS.min_quantity}`,
    ]);
  });

  it('puts nothing but a catalog entry in the destination', () => {
    // What makes a plan link safe to share: no visitor, no amount, no tracking.
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      const query = new URLSearchParams(
        (href.split('?')[1] ?? '').replace(/&amp;/g, '&'),
      );
      for (const key of query.keys()) {
        expect(['plan', 'term', 'credits']).toContain(key);
      }
      // A quantity is not an amount: the page states no total anywhere.
      expect(query.has('amount')).toBe(false);
      expect(query.has('total')).toBe(false);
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
  const html = renderFaq(catalog);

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

  it('offers exactly the plans on sale, at the amount actually billed', () => {
    expect(app.offers).toHaveLength(planIds.length + 1);

    for (const id of planIds) {
      const term = defaultTerm(id);
      const billed = term ? planTerms(id)?.[term] : undefined;
      const offer = app.offers.find(
        (o: { name: string }) => o.name === PLANS[id].name,
      );
      /*
       * The BILLED amount, not the per-month rate. A rich result quoting
       * $22.95 for a charge of $68.85 is the same deception the visible card
       * is written to avoid, somewhere the buyer cannot see the correction.
       */
      expect(offer.price).toBe(
        ((billed?.billed_cents ?? PLANS[id].price_cents) / 100).toFixed(2),
      );
      expect(offer.priceCurrency).toBe(PLANS[id].currency);
      // A rich result's link lands where the visible card's does.
      expect(offer.url).toMatch(/\/plans\?(plan|credits)=/);
    }

    const credits = app.offers.find(
      (o: { name: string }) => o.name === CREDITS.name,
    );
    expect(credits.price).toBe((CREDITS.unit_price_cents / 100).toFixed(2));
  });

  it('lists no plan a visitor could no longer buy', () => {
    for (const id of retired) {
      expect(
        app.offers.find((o: { name: string }) => o.name === PLANS[id].name),
      ).toBeUndefined();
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

describe('the term tabs work without a script', () => {
  const css = readFileSync(new URL('./site.css', import.meta.url), 'utf8');

  /*
   * The reveal is one CSS rule per term. A term added to the catalog with no
   * rule here would render a panel nothing can ever show — a price silently
   * missing from a pricing page, which is the worst place for one to hide.
   */
  it('reveals every term the catalog defines', () => {
    for (const term of BILLING_TERMS) {
      expect(css).toContain(`[value='${term}']:checked`);
      expect(css).toContain(`[data-panel='${term}']`);
    }
  });

  it('keeps the radios focusable rather than display:none', () => {
    // `display: none` would drop them out of the tab order and hand keyboard
    // users a control they can see and cannot reach.
    const block = css.slice(css.indexOf('.plan__term-input {'));
    expect(block.slice(0, 260)).not.toContain('display: none');
    expect(block).toContain('clip-path');
  });
});

describe('an inclusion is one grid item, not several', () => {
  const html = renderPricing(catalog, APP);

  /*
   * `.plan__includes li` is a two-column grid: the tick, then the sentence.
   * CSS Grid promotes a bare text run into an ANONYMOUS grid item, so emitting
   * `<strong>150</strong> tailored resumes…` as siblings made three items for
   * two columns — the sentence dropped into the next row under the tick and
   * wrapped at 1.35rem, one word per line, down the entire card.
   *
   * Asserted on STRUCTURE because no copy assertion can see it: every word was
   * still present and in the right order while the card was unreadable.
   */
  it('puts the whole sentence in a single element after the tick', () => {
    const items = html.match(/<li>[\s\S]*?<\/li>/g) ?? [];
    expect(items.length).toBeGreaterThan(0);

    for (const item of items) {
      const after = item.slice(item.indexOf('</svg>') + '</svg>'.length);
      const body = after.replace(/<\/li>$/, '').trim();
      /* One element, and nothing loose beside it. */
      expect(body.startsWith('<span>')).toBe(true);
      expect(body.endsWith('</span>')).toBe(true);
    }
  });
});
