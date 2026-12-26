import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import {
  BILLING_TERMS,
  CREDITS,
  DAILY_SAFETY_LIMITS,
  defaultTerm,
  formatPrice,
  hasFalseUnlimitedClaim,
  offeredPlans,
  orderedTerms,
  PLANS,
  planTerms,
  PROCESSORS,
  termSaving,
  UNLIMITED_NOTE,
  unlimitedWork,
  type PlanId,
  KNOWLEDGE_BASE,
  TEMPLATES,
  TRANSLATION_LANGUAGES,
  TemplateIdSchema,
} from '@resumegraph/core';
import {
  faqEntries,
  HERO_DEMO_TEMPLATE,
  PROBLEM,
  SHOWCASE,
  SITE_URL,
  type SafetyLimits,
} from './content.js';
import { resolveSubscribeUrl, templateUrl } from './app-url.js';
import {
  articleDate,
  articlePath,
  canonicalFor,
  esc,
  renderArticle,
  renderArticleLd,
  renderBlogIndex,
  renderBreadcrumbs,
  renderHeroDemo,
  renderHeroShot,
  renderNav,
  renderStory,
  renderWalkthrough,
  renderIncluded,
  renderComparison,
  renderFaq,
  renderFooterColumns,
  AFFILIATE,
  TOP_RATE,
  renderAffiliateDescription,
  renderAffiliateExample,
  renderAffiliateHeadline,
  renderAffiliateTerms,
  renderPricing,
  renderProblem,
  renderShowcase,
  renderHreflang,
  renderLangToggle,
  renderStructuredData,
  renderTemplateGallery,
  renderTemplatePaper,
  renderHeroTrust,
  renderPayMarks,
  renderProof,
  renderSubscribe,
} from './render.js';
import { ARTICLE_COPY, ARTICLES, RULE_ES } from './blog.js';
import { templateImagePath, TEMPLATE_IMAGE_SIZE } from './shots.js';
import {
  EXAMPLES_COPY,
  exampleMeta,
  examplePath,
  renderExample,
  renderExamplesIndex,
  renderExampleLd,
  type ExampleCatalog,
} from './examples.js';
import { renderLlmsTxt, renderSitemap } from './site-files.js';
import {
  EN,
  LOCALES,
  PAGE_PATHS,
  type Locale,
  type PageKey,
} from './locale.js';

const catalog = {
  TRANSLATION_LANGUAGES,
  PLANS,
  CREDITS,
  DAILY_SAFETY_LIMITS,
  unlimitedWork,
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
const FIGURES = {
  freeLimit: PLANS.free.limit,
  proLimit: PLANS.pro.limit,
  safety: DAILY_SAFETY_LIMITS,
};
const FAQ = faqEntries(FIGURES);

/** One plan's card out of the rendered pricing section. */
const planArticle = (id: PlanId, html: string): string =>
  new RegExp(`<article[^>]*data-plan="${id}"[\\s\\S]*?</article>`).exec(
    html,
  )?.[0] ?? '';
const cardLines = (id: PlanId, copy: (typeof LOCALES)[Locale]): string[] =>
  [
    ...planArticle(id, renderPricing(catalog, APP, copy)).matchAll(
      /<li\b[^>]*>([\s\S]*?)<\/li>/g,
    ),
  ].map((m) =>
    m[1]
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
  );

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

  /*
   * The cheapest offered plan is the baseline: it prints its inclusions in full,
   * because there is nothing above it to inherit from.
   */
  const base = offered[0];
  /*
   * Widened deliberately. `details.includes` is a readonly tuple of string
   * LITERALS, so `base.details.includes.includes(item)` narrows the argument to
   * the baseline's own union and rejects every other plan's lines at compile
   * time. Vitest transpiles with esbuild and never typechecks, so this only
   * surfaces under `nx typecheck` — which is a CI gate, and where it belongs.
   */
  const baseLines: readonly string[] = base.details.includes;

  it('renders the cheapest plan exactly as the catalog states it', () => {
    expect(text).toContain(base.details.name);
    for (const item of base.details.includes) expect(text).toContain(item);
  });

  /*
   * Every paid card is a DELTA. Reprinting the baseline's inclusions made the
   * reader compare seven near-identical sentences to find the two that differ —
   * and the two that differ are the entire reason the card exists.
   */
  const paidIds = planIds.filter((id) => id !== base.id);

  /*
   * Scoped to ONE card. Asserting absence across the whole grid is wrong and
   * quietly so: the baseline card still prints those lines, correctly, so a
   * page-wide `not.toContain` fails even when the dedupe worked perfectly.
   */
  const cardFor = (id: PlanId) => {
    const at = html.indexOf(`data-plan="${id}"`);
    expect(at).toBeGreaterThan(-1);
    const end = html.indexOf('</article>', at);
    return html.slice(at, end).replace(/<[^>]+>/g, '');
  };

  it.each(paidIds)('%s lists only what it adds to the baseline', (id) => {
    const plan = PLANS[id];
    const card = cardFor(id);
    expect(card).toContain(plan.name);
    expect(card).toContain(`Everything in ${base.details.name}, plus`);

    for (const item of plan.includes) {
      const inherited =
        baseLines.includes(item) && !item.startsWith(`${plan.limit} `);
      if (inherited) expect(card).not.toContain(item);
      else expect(card).toContain(item);
    }
  });

  it('leaves the baseline card printing its own list in full', () => {
    const card = cardFor(base.id);
    expect(card).not.toContain('Everything in');
  });

  /*
   * The safety property the dedupe must never cost us: whatever else a card
   * drops, it may not drop the number the meter enforces. Today the figures
   * differ so the line survives on its own, but that is a property of the
   * current data rather than a rule, and `addedTo` keeps it deliberately.
   */
  it.each(planIds)('%s still advertises its enforced allowance', (id) => {
    const plan = PLANS[id];
    const allowance = plan.includes.find((l) => l.startsWith(`${plan.limit} `));
    /* Thrown rather than asserted-then-bang: it narrows the type without a
       non-null assertion, and names the plan in the failure. */
    if (!allowance) throw new Error(`${id} advertises no allowance line`);
    expect(cardFor(id)).toContain(allowance);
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
        // The term chosen here survives the trip into the app's checkout.
        expect(html).toContain(`/checkout?plan=${id}&amp;term=${term}`);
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
    /* The catalog's own rule: a card says "unlimited" only where it is true. */
    for (const id of planIds) {
      for (const copy of [EN, LOCALES.es]) {
        for (const line of cardLines(id, copy)) {
          expect(hasFalseUnlimitedClaim(id, line), line).toBe(false);
        }
      }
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

  it.each(['en', 'es'] as const)(
    'says beside Pro’s list what unlimited means, with the catalog’s limits (%s)',
    (lang) => {
      const copy = LOCALES[lang];
      const card = (limits: SafetyLimits) =>
        planArticle(
          'pro',
          renderPricing({ ...catalog, DAILY_SAFETY_LIMITS: limits }, APP, copy),
        );
      expect(cardLines('pro', copy)[1]).toMatch(/^300 /);
      expect(card(FIGURES.safety)).toContain(
        copy.ui.unlimitedNote(FIGURES.safety),
      );
      // Nothing on Pro is behind the phone's "see all" toggle.
      expect(card(FIGURES.safety)).not.toContain('plan__more');

      // Another limit in the catalog is another figure, on the card and the FAQ.
      const changed = {
        feature: 77,
        cover_letter: 66,
        assessment: 12,
        rewrite: 33,
      };
      expect(card(changed)).toMatch(/77[^<]*66[^<]*12/);
      const faq = copy.faqEntries({ ...FIGURES, safety: changed });
      expect(faq.some(({ a }) => /66[^<]*77[^<]*12[^<]*33/.test(a))).toBe(true);
      expect(faq.some(({ q }) => q.includes('300'))).toBe(true);
    },
  );

  it('defines unlimited in the app’s own words', () => {
    expect(EN.ui.unlimitedNote(DAILY_SAFETY_LIMITS)).toBe(UNLIMITED_NOTE);
  });

  it('states the unit price, the cheaper volume prices, and what one credit grants', () => {
    expect(html).toContain(CREDITS.name);
    for (const band of CREDITS.bands) {
      expect(html).toContain(formatPrice(band.unit_price_cents));
    }
    for (const band of CREDITS.bands.slice(1)) {
      expect(html).toContain(`from ${band.from}`);
    }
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
    expect(html).toContain('Recommended');
  });

  it('sends every paid CTA to the checkout for the entry it advertises', () => {
    // The commercial page holds no session, so it cannot start a checkout — it
    // hands the choice to the app's checkout, which shows the amount and waits
    // for the buyer. A plan sold by term contributes one link per term.
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs).toEqual([
      ...offered.flatMap(({ id }) => {
        const terms = orderedTerms(id);
        return terms.length
          ? terms.map((t) => `${APP}/checkout?plan=${id}&amp;term=${t.term}`)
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

describe('the problem beats', () => {
  const html = renderProblem();

  it('renders every beat as type, not as a card', () => {
    expect(html.match(/class="beat"/g)).toHaveLength(PROBLEM.length);
    for (const beat of PROBLEM) {
      expect(html).toContain(beat.title);
      expect(html).toContain(beat.body);
    }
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
  /*
   * Looked up by `@type`, not by position. These were `graph[0]` and `graph[1]`,
   * which broke the moment `Organization` and `WebSite` were prepended — the
   * graph is a set of nodes, and the order it happens to be serialised in is not
   * part of the contract.
   */
  const node = (type: string) =>
    json['@graph'].find((n: { '@type': string }) => n['@type'] === type);
  const app = node('SoftwareApplication');

  it.each(Object.keys(LOCALES) as Locale[])(
    'describes no video while the page shows none (%s)',
    (l) => {
      const ld = renderStructuredData(catalog, APP, LOCALES[l]);
      expect(ld).not.toContain('VideoObject');
      expect(renderStory(LOCALES[l])).not.toContain('<video');
    },
  );
  const faq = node('FAQPage');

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
      expect(offer.url).toMatch(/\/(plans|checkout)\?(plan|credits)=/);
    }

    const credits = app.offers.find(
      (o: { name: string }) => o.name === CREDITS.name,
    );
    expect(credits.price).toBe(
      (CREDITS.bands[0].unit_price_cents / 100).toFixed(2),
    );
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

describe('the demonstrated features', () => {
  const html = renderShowcase();

  /*
   * The page's argument depends on these being SHOWN. A block whose copy
   * rendered without its illustration would leave the section making exactly
   * the claim it was built to stop making — that the product is described
   * rather than demonstrated.
   */
  it('renders every block with its copy and its illustration', () => {
    expect(html.match(/class="show"/g)).toHaveLength(SHOWCASE.length);
    for (const item of SHOWCASE) {
      expect(html).toContain(item.title);
      expect(html).toContain(item.body);
    }
  });

  /*
   * Each mock is a picture built out of rows and pills. Without the label it is
   * a stream of decorative fragments to anyone who cannot see it.
   */
  it('gives each illustration an accessible name', () => {
    const labels = html.match(/aria-label="[^"]+"/g) ?? [];
    expect(labels).toHaveLength(SHOWCASE.length);
    for (const item of SHOWCASE) {
      expect(html).toContain(`role="img" aria-label="${item.label}"`);
    }
  });

  it('puts the copy before its figure so the collapsed order reads', () => {
    /* Alternation is CSS's job (`:nth-child(even)`). If the markup ever flipped
       instead, a narrow screen would meet the illustration before the sentence
       explaining it. */
    for (const block of html.match(
      /<article class="show">[\s\S]*?<\/article>/g,
    ) ?? []) {
      expect(block.indexOf('show__copy')).toBeLessThan(
        block.indexOf('show__figure'),
      );
    }
  });

  it('renders the hero demo as one labelled image, its steps in order', () => {
    const demo = renderHeroDemo();
    expect(demo).toContain(`role="img" aria-label="${EN.heroDemo.label}"`);
    const scenes = ['posting', 'gaps', 'answer', 'rewrite', 'matched'].map(
      (s) => demo.indexOf(`demo__scene--${s}`),
    );
    expect(scenes).toEqual([...scenes].sort((a, b) => a - b));
    expect(scenes).not.toContain(-1);
    /* `style-src 'self'` refuses a style attribute: timing lives in site.css. */
    expect(demo).not.toContain('style=');
  });

  it.each(Object.keys(LOCALES) as Locale[])(
    'counts the translation languages from the catalog (%s)',
    (l) => {
      const html = renderIncluded({ TRANSLATION_LANGUAGES }, LOCALES[l]);
      expect(html).toContain(
        LOCALES[l].included.translate.body(TRANSLATION_LANGUAGES.length),
      );
    },
  );

  it.each(Object.keys(LOCALES) as Locale[])(
    'links each problem to its guide (%s)',
    (l) => {
      const html = renderProblem(LOCALES[l]);
      for (const item of LOCALES[l].problem) {
        if (item.read) expect(html).toContain(articlePath(item.read, l));
      }
    },
  );

  it('ends on a template the catalog calls ATS-safe', () => {
    expect(TEMPLATES[HERO_DEMO_TEMPLATE]?.ats.length).toBeGreaterThan(0);
    expect(renderHeroDemo()).toContain(`tp--${HERO_DEMO_TEMPLATE}`);
  });

  it.each(Object.keys(LOCALES) as Locale[])(
    'offers the walkthrough on request, from the site (%s)',
    (l) => {
      const figure = renderWalkthrough(LOCALES[l]);
      const video = LOCALES[l].heroVideo;
      if (!video) throw new Error('the page has a walkthrough');
      /* Nothing downloads until the visitor presses play. */
      expect(figure).toMatch(/<video[^>]*\bpreload="none"/);
      expect(figure).not.toMatch(/<video[^>]*\bautoplay\b/);
      for (const file of [video.poster, ...video.sources.map((s) => s.src)]) {
        expect(figure).toContain(file);
        expect(
          existsSync(new URL(`../public${file}`, import.meta.url)),
          file,
        ).toBe(true);
      }
    },
  );

  it('adds no heading to the hero above the page sections', () => {
    expect(renderHeroDemo()).not.toMatch(/<h[1-6]\b/);
  });

  it.each(Object.keys(LOCALES) as Locale[])(
    'puts the rewritten bullets in the finished resume word for word (%s)',
    (l) => {
      const { rewrite, result } = LOCALES[l].heroDemo;
      const written = result.resume.experience[0].bullets;
      expect(
        rewrite.pairs.map((p) => p.after.replace(/<\/?mark>/g, '')),
      ).toEqual(written.slice(0, rewrite.pairs.length));
    },
  );

  /*
   * The spine used to be three bands — a capability grid, a steps rail and
   * these blocks — saying the same thing in ten cards. They are one band now,
   * and each block has to carry the step number and the time, because that is
   * the reassurance the deleted rail was holding.
   */
  it('numbers each step and states what it costs the reader', () => {
    for (const item of SHOWCASE) {
      expect(html).toContain(`>${item.step}</span>`);
      expect(html).toContain(item.time);
    }
  });

  /*
   * The footer's hrefs go through the SAME `%APP_URL%` substitution as the ones
   * typed into `index.html` — one rule, applied in `transformIndexHtml`, rather
   * than a second resolution path that could point somewhere else.
   */
  it('leaves the app placeholder for the config to resolve', () => {
    expect(renderFooterColumns()).toContain('%APP_URL%');
  });
});

describe('the page ships only the fonts it sets', () => {
  const css = readFileSync(new URL('./site.css', import.meta.url), 'utf8');
  const fontCss = readFileSync(new URL('./fonts.css', import.meta.url), 'utf8');

  /*
   * Was: "downloads no family Google Fonts was never asked for". The request is
   * gone — the faces are served from this origin now — so the same guarantee is
   * asserted against what is SHIPPED instead of what is requested. A face in
   * `public/fonts` that no rule sets is dead weight on every deploy.
   */
  it('declares only the families the page sets', () => {
    const families = new Set(
      [...fontCss.matchAll(/font-family: '([^']+)'/g)].map((m) => m[1]),
    );
    expect([...families]).toEqual(['Figtree']);
    for (const family of families) expect(css).toContain(`'${family}'`);
  });

  it('carries only latin subsets — nothing on this site sets another script', () => {
    const files = [...fontCss.matchAll(/url\('\/fonts\/([^']+)'\)/g)].map(
      (m) => m[1],
    );
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(f).toMatch(/-latin(-ext)?\.woff2$/);
  });

  it('sets the family locally without touching the token library', () => {
    /* The override is local. `libs/ui-tokens` keeps its own typeface for the
       application, and this page must not reach it. */
    expect(css).toContain('--font-sans:');
    expect(css).toContain("@import './fonts.css';");
  });
});

const PAGES = ['index', 'privacy', 'terms', 'affiliates'] as const;
/*
 * Pages are directory indexes now (`privacy/index.html`), except the roots.
 * Resolved here so the several dozen call sites below did not each have to
 * learn the layout.
 */
/*
 * Cookieless visit counts (Umami), on the production domain only. The privacy
 * page names it, and the CSP allows its script and endpoint and nothing else.
 */
const ANALYTICS_TAG =
  /<script\s+defer\s+src="https:\/\/cloud\.umami\.is\/script\.js"\s+data-website-id="3d58dac6-b370-4516-b50c-be3a8783ffbe"\s+data-domains="resumegraph\.io"\s+data-do-not-track="true"\s*><\/script>/;

const pageHtml = (name: string) => {
  /* A name that already ends in `index` IS the directory index — `blog/index`
     is `blog/index.html`, not `blog/index/index.html`. */
  const file = name.endsWith('index') ? `${name}.html` : `${name}/index.html`;
  return readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
};

describe('the legal documents', () => {
  /*
   * A product that takes a resume, an employment history and a set of answers
   * about it cannot ship a front door with no privacy policy and no terms.
   */
  /*
   * Split in two, because the links are DATA. The footer is rendered from
   * `FOOTER_COLUMNS` at build time, so the source pages carry the marker and the
   * renderer carries the hrefs — asserting the hrefs against the source files
   * only proves the build has not run yet.
   */
  it.each(PAGES)('%s carries the shared footer', (name) => {
    expect(pageHtml(name)).toContain('<!--FOOTER_COLUMNS-->');
  });

  it('the shared footer links both documents', () => {
    const footer = renderFooterColumns();
    expect(footer).toContain('href="/privacy"');
    expect(footer).toContain('href="/terms"');
  });

  /*
   * Formless is the property that matters here: these pages collect nothing.
   * The script count is asserted in "the language preference" — it is exactly
   * one, and it is known.
   */
  it.each(PAGES)('%s carries no form of its own', (name) => {
    /*
     * Narrowed, not dropped. The subscribe band posts to a hosted list provider
     * and is injected at build time, so the SOURCE pages still carry no form —
     * and nothing on this site ever posts to this site. `connect-src` allows
     * only the analytics endpoint, the script count is known, and these pages store
     * nothing. What changed is that one band hands an address to somebody else,
     * which is asserted in "the subscribe band" below.
     */
    expect(pageHtml(name)).not.toContain('<form');
  });

  /*
   * The single most material disclosure this product owes anybody: resume text
   * and interview answers are transmitted to a model provider to produce the
   * output. A policy that omits it is worse than no policy.
   */
  it('names the model provider that receives resume text', () => {
    expect(pageHtml('privacy')).toContain('Anthropic');
  });

  /*
   * The observability boundary is enforced in `apps/api`'s composition root.
   * The policy describes it as enforced, so this assertion is what keeps the two
   * from drifting apart in the direction that matters.
   */
  it('states the observability boundary the code enforces', () => {
    const html = pageHtml('privacy');
    expect(html).toContain('Sentry');
    expect(html).toMatch(
      /no resume text, job posting text or interview answer/,
    );
  });

  /*
   * The policy claims the site makes no third-party requests. That is a claim
   * about the CODE, so it is asserted against the code — it was true only after
   * the typeface stopped coming from Google Fonts, and it would quietly become a
   * lie again the first time anything external was added back.
   */
  it('claims one third-party request, the analytics, and makes no other', () => {
    expect(pageHtml('privacy')).toMatch(
      /the only third-party request this site makes/,
    );
    expect(pageHtml('es/privacidad')).toMatch(
      /la única petición a terceros que hace este sitio/,
    );
    for (const name of [
      'index',
      'privacy',
      'terms',
      'affiliates',
      'es/index',
      'es/privacidad',
      'es/terminos',
      'es/afiliados',
    ]) {
      const html = pageHtml(name);
      /* What the page LOADS: a plain link (`<a href>`, e.g. the Chrome Web
         Store) requests nothing until the reader follows it. */
      const external = [
        ...html.matchAll(
          /<(?!a\b)[a-z]+\b[^>]*?\b(?:href|src)="(https?:)?\/\/([^"/]+)/g,
        ),
      ];
      expect(external.map((m) => m[2])).toEqual(['cloud.umami.is']);
    }
  });

  /*
   * The processors come from the data inventory in `libs/core` (#28), so a new
   * one added there fails here until the policy names it — in every language.
   */
  it('names every processor the inventory lists', () => {
    for (const page of ['privacy', 'es/privacidad']) {
      const html = pageHtml(page);
      for (const processor of PROCESSORS) {
        expect(html, `${page}: ${processor.name}`).toContain(processor.name);
      }
    }
  });

  it('states the retention periods and the rights, in both languages', () => {
    const en = pageHtml('privacy');
    expect(en).toContain('privacy@resumegraph.io');
    expect(en).toMatch(/We do not keep the file you upload/);
    expect(en).toMatch(/deleted automatically after 30\s+days/);
    expect(en).toMatch(/and then 10 years/);
    expect(en).toMatch(/Download your data/);
    expect(en).toMatch(/data protection authority/);

    const es = pageHtml('es/privacidad');
    expect(es).toMatch(/No guardamos el archivo que subes/);
    expect(es).toMatch(/a los 30\s+días/);
    expect(es).toMatch(/después 10 años/);
    expect(es).toMatch(/Descargar tus datos/);
  });

  /* Google verifies the app against these statements (#177). */
  it('states what happens to Google Calendar data, in both languages', () => {
    const en = pageHtml('privacy');
    expect(en).toMatch(/We never store the guests or the description/);
    expect(en).toMatch(/not sent to our AI model provider/);
    expect(en).toMatch(/including the Limited Use requirements/);

    const es = pageHtml('es/privacidad');
    expect(es).toMatch(/Nunca guardamos los invitados ni la descripción/);
    expect(es).toMatch(/no se envían a nuestro proveedor del modelo\s+de IA/);
    expect(es).toMatch(/uso limitado \(Limited Use\)/);
  });

  it('states what deleting an account does, in both languages', () => {
    const en = pageHtml('terms');
    expect(en).toMatch(/cancels any subscription/);
    expect(en).toMatch(/forfeits unused\s+credits/);
    expect(en).toMatch(/at least 16/);

    const es = pageHtml('es/terminos');
    expect(es).toMatch(/cancela cualquier suscripción/);
    expect(es).toMatch(/créditos sin usar/);
    expect(es).toMatch(/al menos 16/);
  });

  /*
   * A legal page is edited and dated by a person, so its figures are typed. This
   * is what fails when the catalog moves and the terms do not.
   */
  it('states the plan limits the catalog enforces, in both languages', () => {
    const { feature, cover_letter, assessment, rewrite } = DAILY_SAFETY_LIMITS;
    const text = (name: string) => pageHtml(name).replace(/\s+/g, ' ');
    const en = text('terms');
    expect(en).toContain(`Pro includes ${PLANS.pro.limit} matched resumes`);
    expect(en).toContain(
      `up to ${cover_letter} cover letters, ${feature} translations, ${feature} additions to your career profile and ${assessment} skills assessments a day`,
    );
    expect(en).toContain(`limited to ${rewrite} times a day`);
    const es = text('es/terminos');
    expect(es).toContain(`Pro incluye ${PLANS.pro.limit} currículums`);
    expect(es).toContain(
      `hasta ${cover_letter} cartas de presentación, ${feature} traducciones, ${feature} incorporaciones a tu perfil profesional y ${assessment} evaluaciones de habilidades al día`,
    );
    expect(es).toContain(`se limita a ${rewrite} veces al día`);
  });

  it('never calls matched resumes unlimited', () => {
    const rendered = [EN, LOCALES.es].flatMap((copy) => [
      renderPricing(catalog, APP, copy),
      renderFaq(catalog, copy),
    ]);
    /* Every page's own markup, and what is rendered into it. */
    const root = new URL('..', import.meta.url);
    const pages = readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((f) => /index\.html$/.test(f) && !/dist|node_modules/.test(f))
      .map((f) => readFileSync(new URL(f, root), 'utf8'));
    expect(pages.length).toBeGreaterThan(10);
    for (const html of [...pages, ...rendered]) {
      expect(html).not.toMatch(
        /unlimited\s+((matched|tailored)\s+)?resumes\b|currículums(\s+adaptados)?\s+ilimitados/i,
      );
    }
  });

  it('states the guarantee and promises no outcome', () => {
    const html = pageHtml('terms');
    expect(html).toMatch(/what your source resume already states/);
    expect(html).toMatch(/no interview, no offer and no hiring outcome/);
  });
});

describe('the language preference', () => {
  const ALL = [
    ...PAGES,
    'es/index',
    'es/privacidad',
    'es/terminos',
    'es/afiliados',
  ];

  /*
   * Was: "the page ships no script tag". It ships exactly one now — the language
   * preference — and the guarantee is narrowed rather than dropped, because
   * "one small, known script" and "whatever anyone adds later" are very
   * different properties, and only the first is worth the CSP this site sends.
   */
  it.each(ALL)(
    '%s carries exactly two scripts: that one, and the analytics tag',
    (name) => {
      const html = pageHtml(name);
      const scripts =
        html.match(/<script\b(?![^>]*application\/ld\+json)/g) ?? [];
      expect(scripts).toHaveLength(2);
      expect(html).toContain('localStorage.setItem(K, q[1])');
      expect(html).toMatch(ANALYTICS_TAG);
    },
  );

  /*
   * Byte-identical across every page, or one CSP hash cannot cover them all and
   * the pages whose copy drifted would silently stop executing it.
   */
  it('ships the same script on every page', () => {
    const bodies = new Set(
      ALL.map(
        (n) => pageHtml(n).match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? '',
      ),
    );
    expect(bodies.size).toBe(1);
  });

  /*
   * The CSP names the script by hash. Nothing warns you when they diverge — the
   * browser simply refuses to run it, in production, silently. So the hash is
   * recomputed here from the script the pages actually carry.
   */
  it('is the script the content security policy allows', () => {
    const body =
      pageHtml('index').match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? '';
    const hash = createHash('sha256').update(body).digest('base64');
    const csp = JSON.parse(
      readFileSync(new URL('../../../firebase.json', import.meta.url), 'utf8'),
    )
      .hosting.find((h: { target?: string }) => h.target === 'marketing')
      .headers.find((r: { source: string }) => r.source === '**')
      .headers.find(
        (x: { key: string }) => x.key === 'Content-Security-Policy',
      ).value;
    expect(csp).toContain(`script-src 'sha256-${hash}='`.replace('==', '='));
    expect(csp).toContain(hash);
    expect(csp).not.toContain('unsafe-inline');
  });

  /*
   * Only the ROOT redirects. Bouncing a deep link by browser language breaks
   * shared URLs, and it is what makes an auto-translating site uncrawlable —
   * a crawler sends no Accept-Language, so it must still reach every page.
   */
  it('redirects from the root and nowhere else', () => {
    const body =
      pageHtml('index').match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? '';
    expect(body).toContain("location.pathname !== '/'");
    expect(body).toContain("location.replace('/es')");
  });

  /* An explicit choice must survive the next visit, or the site overrides a
     decision the person already made. */
  it('lets the toggle record an explicit choice', () => {
    expect(renderLangToggle('home', 'es')).toContain('?lang=en');
    expect(renderLangToggle('home', 'en')).toContain('?lang=es');
  });
});

describe('no link points at nothing', () => {
  const index = pageHtml('index');
  const ids = new Set([...index.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

  /*
   * `Inside the product` pointed at `#proof` for a while after the section that
   * carried that id was folded into the spine. Nothing broke loudly — the link
   * just stopped doing anything, which is the failure mode that survives review.
   */
  const anchors = (html: string) =>
    [...html.matchAll(/href="\/#([^"]+)"/g)].map((m) => m[1]);

  it.each(PAGES)('%s links only fragments the home page has', (name) => {
    for (const id of anchors(pageHtml(name))) expect(ids).toContain(id);
  });

  it('the footer links only fragments the home page has', () => {
    for (const id of anchors(renderFooterColumns())) expect(ids).toContain(id);
  });

  /*
   * Root-relative, because the footer and masthead are shared with the legal
   * pages: a bare `#how` there addresses an id that page does not have.
   */
  it.each(PAGES)('%s uses root-relative fragments', (name) => {
    expect(pageHtml(name)).not.toMatch(/href="#(?!main\b)/);
  });
});

describe('the sitemap lists every page that is served', () => {
  const xml = renderSitemap();

  it('carries the front page and both legal documents', () => {
    expect(xml).toContain('<loc>https://resumegraph.io/</loc>');
    expect(xml).toContain('<loc>https://resumegraph.io/privacy</loc>');
    expect(xml).toContain('<loc>https://resumegraph.io/terms</loc>');
  });

  /* Generated from the route table, so no page can ship without an entry. */
  it('lists every routed page in both languages', () => {
    for (const paths of Object.values(PAGE_PATHS)) {
      for (const path of Object.values(paths)) {
        expect(xml).toContain(
          `<loc>${new URL(path, 'https://resumegraph.io/').toString()}</loc>`,
        );
      }
    }
  });
});

describe('the resume example pages', () => {
  const ex = { TEMPLATES } as unknown as ExampleCatalog;
  /* One page per template the gallery shows, which is the set with a record. */
  const ids = Object.keys(EN.templateGallery.previews);

  it.each(Object.keys(LOCALES) as Locale[])(
    'gives every template its own URL (%s)',
    (l) => {
      const paths = ids.map((id) => examplePath(id, l));
      expect(new Set(paths).size).toBe(ids.length);
      for (const path of paths) expect(path).toMatch(/^\/[a-z0-9/-]+$/);
    },
  );

  it.each(Object.keys(LOCALES) as Locale[])(
    'keeps every title and description in SERP limits (%s)',
    (l) => {
      for (const id of ids) {
        const m = exampleMeta(ex, id, l);
        expect(m.title.length, `${id} title`).toBeLessThanOrEqual(60);
        expect(m.description.length, `${id} description`).toBeLessThanOrEqual(
          160,
        );
      }
      expect(EXAMPLES_COPY[l].indexTitle.length).toBeLessThanOrEqual(60);
      expect(EXAMPLES_COPY[l].indexDescription.length).toBeLessThanOrEqual(160);
    },
  );

  /* Invented, and said so — on the page, and never as a Person to a crawler. */
  it.each(Object.keys(LOCALES) as Locale[])(
    'labels every example invented (%s)',
    (l) => {
      for (const id of ids) {
        expect(exampleMeta(ex, id, l).sub.toLowerCase()).toMatch(
          /invented|inventado/,
        );
        const ld = renderExampleLd(ex, id, l, SITE_URL);
        expect(ld).not.toContain('"Person"');
        expect(ld).toContain('BreadcrumbList');
      }
    },
  );

  it('lists the catalog guarantees on the English pages', () => {
    for (const id of ids) {
      const html = renderExample(ex, id, 'en', APP);
      for (const g of ex.TEMPLATES[id].ats) expect(html).toContain(esc(g));
      expect(html).toContain(esc(templateUrl(APP, id, 'example')));
    }
  });
});

describe('the comparison and the summary for answer engines', () => {
  it.each(Object.keys(LOCALES) as Locale[])(
    'compares in a real table (%s)',
    (l) => {
      const html = renderComparison(LOCALES[l]);
      expect(html).toContain('<table');
      expect(html).toContain('scope="col"');
      for (const row of LOCALES[l].comparison.rows) {
        expect(row).toHaveLength(LOCALES[l].comparison.cols.length + 1);
      }
    },
  );

  it('counts templates and languages from the catalog', () => {
    const txt = renderLlmsTxt({ TEMPLATES, TRANSLATION_LANGUAGES });
    expect(txt).toContain(`${Object.keys(TEMPLATES).length} resume templates`);
    expect(txt).toContain(`${TRANSLATION_LANGUAGES.length} languages`);
    expect(txt).not.toMatch(/\$\d/);
  });
});

describe('the affiliate programme', () => {
  const html = renderAffiliateExample(catalog, EN);
  const terms = renderAffiliateTerms(catalog, EN);
  const page = pageHtml('affiliates');

  /* One card per kind of purchase, each with its own rate. */
  it('renders a card for every rate', () => {
    const figures = [...html.matchAll(/rate__figure">(\d+)%/g)].map((m) =>
      Number(m[1]),
    );
    expect(figures).toEqual(AFFILIATE.rates.map((r) => r.percent));
  });

  /*
   * The money is DERIVED. An affiliate page that hardcodes an amount is a second
   * source for the same figure, and the day a price moves the two disagree in
   * front of the one audience that will do the arithmetic.
   */
  it('computes every example from the catalog', () => {
    const entry =
      offered.find(({ details }) => details.featured) ??
      offered[offered.length - 1];
    const byMonths = orderedTerms(entry.id).map((t) => t.details);
    const monthly = byMonths.find((d) => d.months === 1)!;
    const longest = byMonths.reduce((a, b) => (b.months > a.months ? b : a));
    const pct = (cents: number, p: number) =>
      formatPrice(Math.round((cents * p) / 100), entry.details.currency);
    const [m, l, c] = AFFILIATE.rates;

    expect(html).toContain(pct(monthly.billed_cents, m.percent));
    // A year of monthly commissions, each paid on its own payment.
    const each = Math.round((monthly.billed_cents * m.percent) / 100);
    expect(html).toContain(
      formatPrice(each * AFFILIATE.months, entry.details.currency),
    );
    expect(html).toContain(pct(longest.billed_cents, l.percent));
    const band = CREDITS.bands[1]!;
    expect(html).toContain(pct(band.from * band.unit_price_cents, c.percent));
    expect(html).toContain(entry.details.name);
  });

  it('states the window, the duration and the payout conditions', () => {
    expect(terms).toContain(`${AFFILIATE.withinDays} days`);
    expect(terms).toContain(`${AFFILIATE.months} months`);
    expect(terms).toContain(`${AFFILIATE.holdDays} days`);
    expect(terms).toContain(formatPrice(AFFILIATE.minimumPayoutCents));
    expect(terms).toMatch(/free account earns nothing/);
    expect(terms).toMatch(/not for life/);
  });

  /* 12 months, never for life, in any copy the page can print. */
  it('never promises commission for life', () => {
    for (const name of ['affiliates', 'es/afiliados']) {
      expect(pageHtml(name)).not.toMatch(
        /as long as they stay|for life|mientras sigan/,
      );
    }
    for (const copy of [EN, LOCALES.es]) {
      const all =
        renderAffiliateExample(catalog, copy) +
        renderAffiliateTerms(catalog, copy);
      expect(all).not.toMatch(/as long as they stay|mientras sigan/);
    }
  });

  /*
   * The headline states the best rate on offer, and it reads it rather than
   * repeating it — it is the most prominent number on the site that is not a
   * price, and a headline contradicting the cards beneath it is the worst place
   * for that drift to land.
   */
  it('promises the top rate for a stated number of months', () => {
    for (const locale of LOCALE_KEYS) {
      const h1 = renderAffiliateHeadline(locale);
      expect(h1).toContain(String(TOP_RATE));
      expect(h1).toContain(String(AFFILIATE.months));
      expect(h1).toMatch(locale === 'es' ? /referidos/ : /referrals/);
      expect(renderAffiliateDescription(locale)).toContain(String(TOP_RATE));
    }
    expect(TOP_RATE).toBe(Math.max(...AFFILIATE.rates.map((r) => r.percent)));
  });

  it('applies by email and promises no dashboard', () => {
    expect(page).toContain(`mailto:${AFFILIATE.email}`);
    expect(page).toMatch(/no partner dashboard/);
  });

  /*
   * A commission expressed as a percentage of payments is worth nothing until
   * payments are taken, and the pricing page already says none are.
   */
  it('discloses that billing is not switched on yet', () => {
    expect(page).toMatch(/[Bb]illing is not switched on yet/);
  });

  /* Every figure on the page is rendered, none typed into the template. */
  it.each(['affiliates', 'es/afiliados'])(
    '%s takes its rates and terms from the renderers',
    (name) => {
      const p = pageHtml(name);
      expect(p).toContain('<!--AFFILIATE_EXAMPLE-->');
      expect(p).toContain('<!--AFFILIATE_TERMS-->');
      expect(p).toContain('__AFFILIATE_DESCRIPTION__');
      for (const rate of AFFILIATE.rates) {
        expect(p).not.toMatch(new RegExp(`\\b${rate.percent}\\s?%`));
      }
    },
  );
});

describe('a container rule does not swallow the components inside it', () => {
  const css = readFileSync(new URL('./site.css', import.meta.url), 'utf8');

  /*
   * `.legal a` is (0,1,1); `.btn--primary` is (0,1,0). Unscoped, the prose-link
   * rule wins on any button inside a legal page and paints its label the same
   * colour as its fill — the CTA renders as an empty blue block, and nothing
   * about the markup looks wrong.
   *
   * Asserted on the SELECTOR because no rendering assertion available here can
   * see it: the anchor, its classes and its text are all present and correct.
   */
  it('scopes the legal prose-link rule away from buttons', () => {
    expect(css).toContain('.legal a:not(.btn)');
    expect(css).not.toMatch(/^\.legal a \{/m);
  });
});

const PAGE_KEYS = Object.keys(PAGE_PATHS) as PageKey[];
const LOCALE_KEYS = Object.keys(LOCALES) as Locale[];

describe('the Spanish site is a site, not a translation layer', () => {
  const es = LOCALES.es;

  /*
   * The pricing grid is the catalog's English, translated sentence by
   * sentence. A catalog line with no Spanish would fall back to English on the
   * Spanish page — which is how "career profile per month" shipped there.
   */
  it('translates every sentence the plan catalog advertises', () => {
    const lines = [
      ...(Object.keys(PLANS) as PlanId[]).flatMap((id) => PLANS[id].includes),
      ...CREDITS.includes,
    ];
    for (const line of lines) {
      expect(es.planText?.line(line), line).toBeDefined();
    }
    for (const id of Object.keys(PLANS)) {
      expect(es.planText?.taglines[id], id).toBeDefined();
    }
  });

  /*
   * Same shape, so one set of renderers can serve both. A locale missing a key
   * would render `undefined` into the page rather than fail, which is the worst
   * available outcome: it ships.
   */
  it('answers every question the English one does', () => {
    expect(es.faqEntries(FIGURES)).toHaveLength(EN.faqEntries(FIGURES).length);
    expect(es.problem).toHaveLength(EN.problem.length);
    expect(es.showcase).toHaveLength(EN.showcase.length);
    expect(es.footerColumns).toHaveLength(EN.footerColumns.length);
  });

  /*
   * The half-translated page is the real risk. Prose gets translated because
   * somebody reads it; the strings buried inside a renderer — term tabs, the
   * savings line, the rollup — do not, and the result reads as a machine
   * translation of a product nobody maintains.
   */
  it('translates the strings that live inside renderers', () => {
    for (const key of Object.keys(EN.ui.termTabs)) {
      expect(es.ui.termTabs[key]).toBeDefined();
      expect(es.ui.termTabs[key]).not.toBe(EN.ui.termTabs[key]);
    }
    expect(es.ui.everythingIn('Free')).not.toBe(EN.ui.everythingIn('Free'));
    expect(es.ui.startOn('Pro')).not.toBe(EN.ui.startOn('Pro'));
    expect(es.ui.recommended).not.toBe(EN.ui.recommended);
    expect(es.coverageLabel.strong).not.toBe(EN.coverageLabel.strong);
  });

  it('renders every section without falling back to English', () => {
    const html = [
      renderPricing(catalog, APP, es),
      renderFaq(catalog, es),
      renderProblem(es),
      renderShowcase(es),
      renderHeroDemo(es),
      renderFooterColumns(es),
      renderAffiliateExample(catalog, es),
    ].join('\n');
    expect(html).toContain(es.ui.recommended);
    expect(html).toContain(es.problem[0].title);
    expect(html).toContain(es.showcase[0].title);
    expect(html).toContain(es.heroDemo.result.receipt);
    expect(html).not.toContain('>Recommended<');
    expect(html).not.toContain('Everything in');
  });

  it.each(Object.keys(LOCALES) as Locale[])(
    'lists the features, counting languages from the catalog (%s)',
    (l) => {
      const ld = renderStructuredData(catalog, APP, LOCALES[l]);
      expect(ld).toContain('"featureList"');
      expect(ld).toContain(`${TRANSLATION_LANGUAGES.length}`);
    },
  );

  it('declares its language in the structured data', () => {
    expect(renderStructuredData(catalog, APP, es)).toContain(
      '"inLanguage":"es"',
    );
  });
});

describe('hreflang', () => {
  /*
   * Reciprocity is the part a search engine actually verifies. A Spanish page
   * claiming an English alternate that does not claim it back is an unverified
   * assertion, and the cluster is dropped — the translation then competes with
   * its own original instead of consolidating with it.
   */
  it.each(PAGE_KEYS)('%s declares the same pair in both languages', (page) => {
    const en = renderHreflang(page, 'en');
    const es = renderHreflang(page, 'es');
    for (const html of [en, es]) {
      expect(html).toContain(
        `hreflang="en" href="${canonicalFor(page, 'en')}"`,
      );
      expect(html).toContain(
        `hreflang="es" href="${canonicalFor(page, 'es')}"`,
      );
      expect(html).toContain(
        `hreflang="x-default" href="${canonicalFor(page, 'en')}"`,
      );
    }
  });

  it.each(LOCALE_KEYS)('%s canonicals point at themselves', (locale) => {
    for (const page of PAGE_KEYS) {
      expect(renderHreflang(page, locale)).toContain(
        `<link rel="canonical" href="${canonicalFor(page, locale)}" />`,
      );
    }
  });

  it('gives every page a distinct URL in each language', () => {
    const urls = PAGE_KEYS.flatMap((p) =>
      LOCALE_KEYS.map((l) => canonicalFor(p, l)),
    );
    expect(new Set(urls).size).toBe(urls.length);
  });
});

describe('the language toggle', () => {
  /*
   * It links the SAME page in the other language. Sending a reader from the
   * Spanish terms to the English front door loses their place, and for a crawler
   * it weakens the very pair the hreflang cluster just declared.
   */
  it.each(PAGE_KEYS)('%s switches to its own counterpart', (page) => {
    expect(renderLangToggle(page, 'en')).toContain(canonicalFor(page, 'es'));
    expect(renderLangToggle(page, 'es')).toContain(canonicalFor(page, 'en'));
  });

  it('labels the language it switches to, in that language', () => {
    expect(renderLangToggle('home', 'en')).toContain('>ES</a');
    expect(renderLangToggle('home', 'es')).toContain('>EN</a');
    expect(renderLangToggle('home', 'en')).toContain('lang="es"');
  });
});

describe('the Spanish pages are wired like the English ones', () => {
  const ES_FILES = ['es/index', 'es/privacidad', 'es/terminos', 'es/afiliados'];

  it.each(ES_FILES)('%s declares Spanish and carries the SEO slots', (name) => {
    const html = pageHtml(name);
    expect(html).toContain('<html lang="es"');
    expect(html).toContain('<!--HREFLANG-->');
    expect(html).toContain('<!--LANG_TOGGLE-->');
    expect(html).toContain('<!--FOOTER_COLUMNS-->');
  });

  it.each(PAGES)('%s carries the SEO slots too', (name) => {
    const html = pageHtml(name);
    expect(html).toContain('<!--HREFLANG-->');
    expect(html).toContain('<!--LANG_TOGGLE-->');
  });

  /* A hardcoded canonical would silently outrank the generated cluster. */
  it.each([...PAGES, ...ES_FILES])('%s hardcodes no canonical', (name) => {
    expect(pageHtml(name)).not.toMatch(/<link rel="canonical"/);
  });
});

describe('production hardening', () => {
  const ALL = [
    ...PAGES,
    'es/index',
    'es/privacidad',
    'es/terminos',
    'es/afiliados',
  ];

  /*
   * Google Fonts costs two extra DNS+TLS connections and a stylesheet round
   * trip BEFORE any text can paint, on every page, on the critical path. It also
   * made the privacy page's claim about third-party requests untrue.
   */
  it.each(ALL)('%s loads no third-party font', (name) => {
    const html = pageHtml(name);
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('fonts.gstatic.com');
  });

  it.each(ALL)('%s preloads the faces that paint first', (name) => {
    const html = pageHtml(name);
    expect(html).toContain('/fonts/figtree-latin.woff2');
    expect(html).toContain('rel="preload"');
    /* Preloading a font without `crossorigin` fetches it TWICE — the preload and
       the CSS request are treated as different resources. */
    expect(html).toMatch(/as="font"[\s\S]{0,200}?crossorigin/);
  });

  /*
   * A social crawler does not resolve a relative `og:image`; it drops it, and
   * the card renders blank — indistinguishable from shipping no image.
   */
  it.each(['home', 'privacy', 'terms', 'affiliates'] as PageKey[])(
    '%s declares an absolute social image in both languages',
    (page) => {
      for (const locale of LOCALE_KEYS) {
        const html = renderHreflang(page, locale);
        expect(html).toContain(
          `<meta property="og:image" content="https://resumegraph.io/og-${locale}.png" />`,
        );
        expect(html).toContain('og:image:width" content="1200"');
        expect(html).toContain('twitter:card" content="summary_large_image"');
      }
    },
  );

  it('ships the images those tags point at', () => {
    for (const locale of LOCALE_KEYS) {
      const png = new URL(`../public/og-${locale}.png`, import.meta.url);
      expect(statSync(png).size).toBeGreaterThan(1000);
    }
  });

  it('ships every font face its stylesheet declares', () => {
    const css = readFileSync(new URL('./fonts.css', import.meta.url), 'utf8');
    const faces = [...css.matchAll(/url\('\/fonts\/([^']+)'\)/g)].map(
      (m) => m[1],
    );
    expect(faces.length).toBeGreaterThan(0);
    for (const file of faces) {
      const path = new URL(`../public/fonts/${file}`, import.meta.url);
      expect(statSync(path).size).toBeGreaterThan(1000);
    }
  });
});

describe('the hosting config', () => {
  const hosting = JSON.parse(
    readFileSync(new URL('../../../firebase.json', import.meta.url), 'utf8'),
  ).hosting.find((h: { target?: string }) => h.target === 'marketing');

  const rule = (source: string) =>
    hosting.headers.find((h: { source: string }) => h.source === source);
  const value = (source: string, key: string) =>
    rule(source)?.headers.find((h: { key: string }) => h.key === key)?.value;

  /*
   * HTML carries the hashed asset names, so a cached page after a deploy points
   * at files that no longer exist. This is the one thing that must revalidate.
   */
  it('lets hashed assets cache forever and never the HTML', () => {
    expect(value('/assets/**', 'Cache-Control')).toContain('immutable');
    expect(value('/fonts/**', 'Cache-Control')).toContain('immutable');
    expect(value('**/*.html', 'Cache-Control')).toContain('must-revalidate');
    expect(value('**/*.html', 'Cache-Control')).toContain('max-age=0');
  });

  /*
   * Found live: every page was served `max-age=3600`. Header rules match the
   * REQUEST path, and `cleanUrls` makes page requests extensionless — `/blog`,
   * not `/blog/index` with an extension — so the html-suffixed rule matched
   * nothing and pages fell through to Firebase's default. A page cached for an
   * hour after a deploy references hashed assets that no longer exist.
   *
   * (The glob is not written out here: a comment containing the star-slash
   * sequence closes the comment, which is how this file stopped compiling once
   * already.)
   */
  it('applies the HTML rule to the paths pages are actually requested at', () => {
    for (const source of ['/', '**/!(*.*)']) {
      expect(value(source, 'Cache-Control'), `no rule for ${source}`).toContain(
        'must-revalidate',
      );
    }
  });

  /* `/privacy` and `/privacy/` would be two URLs for one page, and a canonical
     can only name one — the other competes with it. */
  it('serves each page at exactly one URL', () => {
    expect(hosting.cleanUrls).toBe(true);
    expect(hosting.trailingSlash).toBe(false);
  });

  it('sends a policy matching a site that runs no script', () => {
    const csp = value('**', 'Content-Security-Policy') as string;
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    /* `default-src 'none'` refuses the hero's video without this. */
    expect(csp).toContain("media-src 'self'");
    expect(csp).not.toContain('unsafe-inline');
    expect(value('**', 'X-Content-Type-Options')).toBe('nosniff');
    expect(value('**', 'Strict-Transport-Security')).toContain('max-age=');
  });
});

describe('the 404', () => {
  const html = readFileSync(new URL('../404.html', import.meta.url), 'utf8');

  /* A soft 404 that indexes is worse than a hard one: it competes with the
     pages it should be sending people to. */
  it('is noindex and offers a way back', () => {
    expect(html).toContain('content="noindex, follow"');
    expect(html).toContain('href="/"');
    expect(html).not.toContain('<link rel="canonical"');
  });
});

describe('search presence', () => {
  const ALL = [
    ...PAGES,
    'es/index',
    'es/privacidad',
    'es/terminos',
    'es/afiliados',
  ];

  /*
   * Google renders roughly 580px of title and ~160 characters of description.
   * Past that it truncates, or rewrites the description itself — at which point
   * the copy on the page stopped being the copy in the result.
   */
  it.each(ALL)(
    '%s keeps its title and description inside SERP limits',
    (name) => {
      const html = pageHtml(name);
      const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
      const desc =
        html.match(/name="description"\s*\n?\s*content="([\s\S]*?)"/)?.[1] ??
        '';
      expect(title.replace(/\s+/g, ' ').trim().length).toBeLessThanOrEqual(60);
      expect(desc.replace(/\s+/g, ' ').trim().length).toBeLessThanOrEqual(160);
    },
  );

  /*
   * Blog pages are checked from the COPY, because their titles and descriptions
   * are assembled at build time and never appear in a source file.
   *
   * They were unchecked until now: the earlier attempt to add this was inserted
   * against an anchor that prettier had already reformatted, and
   * `String.replace` no-ops silently when its pattern is absent. Five
   * descriptions were over the limit and nothing failed.
   */
  it('keeps every article title and description inside SERP limits', () => {
    for (const locale of LOCALE_KEYS) {
      for (const a of ARTICLES) {
        const copy = ARTICLE_COPY[locale][a.key];
        expect(
          `${copy.title} — Resume Graph`.length,
          `${a.key}/${locale} title`,
        ).toBeLessThanOrEqual(60);
        expect(
          copy.description.length,
          `${a.key}/${locale} description`,
        ).toBeLessThanOrEqual(160);
      }
    }
  });

  it.each(ALL)('%s has exactly one h1', (name) => {
    expect(pageHtml(name).match(/<h1[ >]/g)).toHaveLength(1);
  });

  /* Titles and descriptions must be distinct, or the pages compete with each
     other for the same query instead of covering different ones. */
  it('gives every page its own title and description', () => {
    const titles = ALL.map(
      (n) => pageHtml(n).match(/<title>([\s\S]*?)<\/title>/)?.[1],
    );
    expect(new Set(titles).size).toBe(titles.length);
  });

  /*
   * One `Organization` node, referenced by id, rather than a copy per page:
   * several copies of one entity is something a search engine then has to
   * reconcile.
   */
  it('declares the organisation once and links the site to it', () => {
    const ld = renderStructuredData(catalog, APP, EN);
    expect(ld).toContain('"@type":"Organization"');
    expect(ld).toContain('"@type":"WebSite"');
    expect(ld).toContain('#organization');
    expect((ld.match(/"@type":"Organization"/g) ?? []).length).toBe(1);
  });

  it('gives subpages a localised breadcrumb trail', () => {
    const en = renderBreadcrumbs('affiliates', 'en', 'Affiliate Programme');
    const es = renderBreadcrumbs('affiliates', 'es', 'Programa de Afiliados');
    expect(en).toContain('"@type":"BreadcrumbList"');
    expect(en).toContain(canonicalFor('home', 'en'));
    expect(es).toContain(canonicalFor('home', 'es').replace(/\//g, '/'));
    expect(es).toContain('Programa de Afiliados');
  });
});

describe('the application origin stays out of the index', () => {
  const fb = JSON.parse(
    readFileSync(new URL('../../../firebase.json', import.meta.url), 'utf8'),
  );
  const app = fb.hosting.find((h: { target?: string }) => h.target === 'app');

  /*
   * The app rewrites every path to one SPA shell, so any URL returns 200 with
   * the same empty document — an unbounded supply of identical thin pages under
   * the brand, competing with the marketing site the CTAs point away from.
   */
  it('sends noindex on every response', () => {
    const tag = app.headers
      ?.find((h: { source: string }) => h.source === '**')
      ?.headers.find((h: { key: string }) => h.key === 'X-Robots-Tag')?.value;
    expect(tag).toContain('noindex');
  });

  /*
   * And crawling stays ALLOWED, deliberately: a crawler has to fetch a URL to
   * see that header. Disallowing in robots.txt would hide it and let the URLs be
   * indexed anyway, without content — the brand ranking a blank page.
   */
  it('still allows crawling, so the header can be seen', () => {
    const robots = readFileSync(
      new URL('../../web/public/robots.txt', import.meta.url),
      'utf8',
    );
    expect(robots).toContain('Allow: /');
    expect(robots).not.toMatch(/^Disallow: \/$/m);
  });
});

describe('the blog is generated from the rulebook', () => {
  const kb = KNOWLEDGE_BASE;

  /*
   * The point of the whole design. A resume blog is the easiest thing in the
   * world to fill with plausible, unfalsifiable advice, and a product that
   * promises not to invent a candidate's experience cannot publish invented
   * guidance beside it. Every statement on the blog is asserted to be a
   * statement the system actually applies — verbatim, not paraphrased.
   */
  it('publishes only rules that exist in the product rulebook', () => {
    const statements = new Set(kb.rules.map((r) => r.statement));
    for (const a of ARTICLES) {
      const html = renderArticle(kb, a.key, 'en');
      const published = [
        ...html.matchAll(/rule__statement">([\s\S]*?)<\/p>/g),
      ].map((m) => m[1]);
      expect(published.length).toBeGreaterThan(0);
      for (const p of published) {
        /* `esc` escapes the markup characters; compare against the same. */
        const match = [...statements].some((st) => esc(st) === p);
        expect(match, `not a rulebook statement: ${p.slice(0, 60)}`).toBe(true);
      }
    }
  });

  /* And the other direction: nothing in the rulebook is left unpublished. */
  it('publishes every rule the product applies', () => {
    const published = ARTICLES.flatMap((a) =>
      [...renderArticle(kb, a.key, 'en').matchAll(/id="([a-z0-9-]+)"/g)].map(
        (m) => m[1],
      ),
    );
    expect(new Set(published).size).toBe(kb.rules.length);
    for (const rule of kb.rules) expect(published).toContain(rule.id);
  });

  /* Every dimension is covered by exactly one article, so a new dimension in
     the rulebook surfaces as a gap rather than disappearing. */
  it('covers every dimension of the rulebook exactly once', () => {
    const dims = ARTICLES.map((a) => a.dimension);
    expect(new Set(dims).size).toBe(dims.length);
    expect(new Set(dims)).toEqual(new Set(kb.rules.map((r) => r.dimension)));
  });

  /*
   * Keyed by rule id, so adding a rule to `libs/core` fails here instead of
   * silently shifting every Spanish rule onto the wrong English one.
   */
  it('has a Spanish rendering for every rule', () => {
    for (const rule of kb.rules) {
      expect(RULE_ES[rule.id], `missing Spanish for ${rule.id}`).toBeDefined();
      expect(RULE_ES[rule.id].statement.length).toBeGreaterThan(20);
      expect(RULE_ES[rule.id].rationale.length).toBeGreaterThan(20);
    }
  });

  it('renders both languages of every article, with distinct copy', () => {
    for (const a of ARTICLES) {
      for (const locale of LOCALE_KEYS) {
        const html = renderArticle(kb, a.key, locale);
        /* Escaped, because copy legitimately contains quotes and ampersands. */
        expect(html).toContain(esc(ARTICLE_COPY[locale][a.key].lede));
        expect(html).toContain(esc(ARTICLE_COPY[locale][a.key].outro));
      }
      expect(ARTICLE_COPY.es[a.key].title).not.toBe(
        ARTICLE_COPY.en[a.key].title,
      );
    }
  });

  it('lists every article on the index, in both languages', () => {
    for (const locale of LOCALE_KEYS) {
      const html = renderBlogIndex(kb, locale);
      for (const a of ARTICLES) {
        expect(html).toContain(articlePath(a.key, locale));
        expect(html).toContain(esc(ARTICLE_COPY[locale][a.key].title));
      }
    }
  });

  /*
   * The article's version is the RULEBOOK's, not a build timestamp: a date that
   * moved on every deploy would tell a search engine the content was updated
   * when nothing had been.
   */
  /*
   * A date, not a build timestamp and not the rulebook version. A reader
   * checking whether hiring advice is current wants to know when it was written,
   * and `dateModified` is what a search result can actually show. Set by hand so
   * it moves when the writing moves, not when the site is rebuilt.
   */
  it('dates each article rather than versioning it', () => {
    const ld = renderArticleLd(kb, 'impact', 'en');
    expect(ld).toContain('"@type":"Article"');
    expect(ld).toContain('"@type":"BreadcrumbList"');
    expect(ld).toContain(`"datePublished":"${ARTICLE_COPY.en.impact.updated}"`);
    expect(ld).toContain(`"dateModified":"${ARTICLE_COPY.en.impact.updated}"`);
    expect(ld).not.toContain('"version"');
  });

  it('gives every article a valid date, shown in the reader’s language', () => {
    for (const locale of LOCALE_KEYS) {
      for (const a of ARTICLES) {
        expect(ARTICLE_COPY[locale][a.key].updated).toMatch(
          /^\d{4}-\d{2}-\d{2}$/,
        );
      }
    }
    expect(articleDate('impact', 'en')).toBe('Updated 4 September 2026');
    expect(articleDate('impact', 'es')).toBe(
      'Actualizado el 4 de septiembre de 2026',
    );
  });

  /*
   * The articles must agree with each other and with the rules they publish. An
   * article that argues with a rule printed on the same page, or with another
   * article, reads as a site that has not made up its mind — which is the
   * opposite of useful to somebody trying to decide what to do.
   */
  it('carries no copy that disputes the product or another article', () => {
    const DISPUTES =
      /is not real|simply not true|is a myth|contradicts|arguably a page short|we would rather say so/i;
    for (const locale of LOCALE_KEYS) {
      for (const a of ARTICLES) {
        const copy = ARTICLE_COPY[locale][a.key];
        const prose = [
          copy.lede,
          copy.outro,
          ...copy.sections.flatMap((sec) => [sec.heading, ...sec.paragraphs]),
        ].join(' ');
        expect(
          DISPUTES.test(prose),
          `${a.key}/${locale} disputes something`,
        ).toBe(false);
      }
    }
  });

  it('gives every article a distinct slug in each language', () => {
    const urls = ARTICLES.flatMap((a) =>
      LOCALE_KEYS.map((l) => articlePath(a.key, l)),
    );
    expect(new Set(urls).size).toBe(urls.length);
  });
});

describe('every internal link resolves to a file', () => {
  /*
   * The bug this exists for: the site links extensionless (`/privacy`,
   * `/blog/<slug>`), which resolved only because Firebase Hosting has
   * `cleanUrls` on. On any other static host — `vite preview`, a plain server, a
   * CDN without clean URLs, the folder opened directly — every internal link
   * past an index page was a 404. The dev server hid it by guessing the `.html`
   * itself, so nothing in development ever failed.
   *
   * Pages are emitted as directory indexes now, which resolve everywhere. This
   * asserts the layout matches the links, against the SOURCE tree, so it fails
   * the moment a link is added that only one host could serve.
   */
  const pageFor = (href: string): string | null => {
    const path = href.split('#')[0].split('?')[0];
    if (!path.startsWith('/')) return null;
    const rel = path.replace(/^\/+/, '').replace(/\/+$/, '');
    /* Assets are files, not pages — `/favicon.svg`, `/fonts/...`. Only
       extensionless paths are pages, and they are what this is about. */
    if (/\.[a-z0-9]+$/i.test(rel)) return null;
    return rel === '' ? 'index.html' : `${rel}/index.html`;
  };

  const SOURCES = [
    ...PAGES,
    'es/index',
    'blog/index',
    'es/blog/index',
    ...ARTICLES.flatMap((a) => LOCALE_KEYS.map((l) => articlePath(a.key, l))),
  ];

  it('resolves every internal href on every page', () => {
    const checked = new Set<string>();
    const files = [
      'index.html',
      'es/index.html',
      'privacy/index.html',
      'terms/index.html',
      'affiliates/index.html',
      'blog/index.html',
      'es/blog/index.html',
      'es/privacidad/index.html',
      'es/terminos/index.html',
      'es/afiliados/index.html',
      ...ARTICLES.flatMap((a) =>
        LOCALE_KEYS.map(
          (l) => `${articlePath(a.key, l).replace(/^\//, '')}/index.html`,
        ),
      ),
    ];

    for (const file of files) {
      const html = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
      for (const m of html.matchAll(/href="(\/[^"]*)"/g)) {
        const target = pageFor(m[1]);
        if (!target) continue;
        checked.add(target);
        expect(
          existsSync(new URL(`../${target}`, import.meta.url)),
          `${file} links ${m[1]} — no ${target}`,
        ).toBe(true);
      }
    }
    /* And it actually looked at something. The nav is checked with the renderers. */
    expect(checked.size).toBeGreaterThan(0);
    expect(SOURCES.length).toBeGreaterThan(0);
  });

  /*
   * `appType: 'mpa'`. The default is `spa`, which serves the ROOT index.html for
   * any unresolved path — so in development every nav link returned 200 with the
   * home page, clicking one looked like nothing happened, and a broken link was
   * indistinguishable from a working one because nothing ever 404s.
   */
  it('does not let the dev server fall back to the home page', () => {
    const config = readFileSync(
      new URL('../vite.config.mts', import.meta.url),
      'utf8',
    );
    expect(config).toContain("appType: 'mpa'");
  });

  /* The rendered footer and blog index are data, not markup, so they are
     checked separately — a dead link there reaches every page at once. */
  it('resolves every internal href the renderers emit', () => {
    const rendered = [
      renderFooterColumns(EN),
      renderFooterColumns(LOCALES.es),
      renderNav(EN),
      renderNav(LOCALES.es),
      renderBlogIndex(KNOWLEDGE_BASE, 'en'),
      renderBlogIndex(KNOWLEDGE_BASE, 'es'),
    ].join('\n');
    for (const m of rendered.matchAll(/href="(\/[^"]*)"/g)) {
      const target = pageFor(m[1]);
      if (!target) continue;
      expect(
        existsSync(new URL(`../${target}`, import.meta.url)),
        `renderer links ${m[1]} — no ${target}`,
      ).toBe(true);
    }
  });
});

describe('external evidence is cited', () => {
  const kb = KNOWLEDGE_BASE;

  /*
   * The rule that makes this blog worth reading rather than worth ignoring. A
   * claim about the world with no citation is indistinguishable from one
   * somebody made up — which is the exact failure this product is built around
   * not committing, so it cannot commit it on its own blog.
   */
  it('gives every source a resolvable https URL and an attribution', () => {
    for (const locale of LOCALE_KEYS) {
      for (const a of ARTICLES) {
        for (const src of ARTICLE_COPY[locale][a.key].sources ?? []) {
          expect(src.url).toMatch(/^https:\/\//);
          expect(src.publisher.length).toBeGreaterThan(1);
          expect(src.year).toMatch(/^\d{4}$/);
          expect(src.title.length).toBeGreaterThan(4);
        }
      }
    }
  });

  /* Both languages cite the same studies — a study is a study whatever language
     you read about it in, and two citation lists would drift. */
  it('cites the same sources in both languages', () => {
    for (const a of ARTICLES) {
      const en = (ARTICLE_COPY.en[a.key].sources ?? []).map((s) => s.url);
      const es = (ARTICLE_COPY.es[a.key].sources ?? []).map((s) => s.url);
      expect(es).toEqual(en);
    }
  });

  it('renders every paragraph and every citation', () => {
    for (const locale of LOCALE_KEYS) {
      for (const a of ARTICLES) {
        const copy = ARTICLE_COPY[locale][a.key];
        const html = renderArticle(kb, a.key, locale);
        for (const sec of copy.sections) {
          expect(html).toContain(esc(sec.heading));
          for (const para of sec.paragraphs) expect(html).toContain(esc(para));
        }
        for (const src of copy.sources ?? []) expect(html).toContain(src.url);
      }
    }
  });

  /*
   * The reader's question is answered before the reference material. Opening
   * with the rule cards made the page read as a specification, which is not what
   * somebody arriving from a search came for.
   */
  it('puts the article above the rule reference', () => {
    const html = renderArticle(kb, 'ats-format', 'en');
    expect(
      html.indexOf(esc(ARTICLE_COPY.en['ats-format'].sections[0].heading)),
    ).toBeLessThan(html.indexOf('class="rules"'));
  });

  /* No article is a dead end: two other articles, in its own language. */
  it.each(LOCALE_KEYS)('links every article onward (%s)', (locale) => {
    for (const a of ARTICLES) {
      const html = renderArticle(kb, a.key, locale);
      expect(a.related).not.toContain(a.key);
      for (const k of a.related) {
        expect(html).toContain(`href="${articlePath(k, locale)}"`);
      }
    }
  });

  /* Outbound citations are `nofollow` — they are references, not endorsements,
     and several point at competitors. */
  it('marks outbound citations nofollow', () => {
    const html = renderArticle(kb, 'ats-format', 'en');
    expect(html).toContain('rel="nofollow noopener"');
  });
});

describe('one spelling of resume across the English site', () => {
  /*
   * The site, the product name and the plan catalog all say "resume". The blog
   * was written with "résumé", which is a defensible style choice on its own and
   * an obvious inconsistency next to "Resume Graph" and "3 matched resumes a
   * month". Two spellings on one site reads as two authors.
   *
   * Spanish is unaffected — it says "currículum" — so this checks the English
   * surfaces only.
   */
  const ENGLISH = [
    'index',
    'privacy',
    'terms',
    'affiliates',
    'blog/index',
    ...ARTICLES.map((a) => articlePath(a.key, 'en').replace(/^\//, '')),
  ];

  it.each(ENGLISH)('%s spells it without accents', (name) => {
    expect(pageHtml(name)).not.toMatch(/résumé/i);
  });

  it('uses the same spelling in the copy the renderers emit', () => {
    const rendered = [
      renderBlogIndex(KNOWLEDGE_BASE, 'en'),
      ...ARTICLES.map((a) => renderArticle(KNOWLEDGE_BASE, a.key, 'en')),
      renderFaq(catalog, EN),
      renderProblem(EN),
      renderShowcase(EN),
    ].join('\n');
    expect(rendered).not.toMatch(/résumé/i);
    expect(rendered).toMatch(/resume/i);
  });
});

describe('no internal URL points at a redirect', () => {
  /*
   * Hosting runs `trailingSlash: false`, so any internal path ending in "/"
   * answers 301. Found in production: the Spanish home was published everywhere
   * as `/es/`, which redirects to `/es` — so the canonical, the hreflang
   * alternate on all 25 pages, the sitemap entry and the language toggle all
   * pointed at a redirect. Several crawlers ignore an hreflang target that
   * redirects, which would have quietly cost the home-page cluster.
   *
   * The root is the one legitimate exception: "/" cannot be written any other
   * way.
   */
  const trailing = (u: string) => {
    /* Resolve the path first: "/#problem" is the root with a fragment, not a
       trailing-slash path. Judging the raw string flagged every anchor link. */
    const path = u.split('#')[0] || '/';
    return path !== '/' && path.endsWith('/');
  };

  it('publishes no path with a trailing slash', () => {
    for (const page of PAGE_KEYS) {
      for (const locale of LOCALE_KEYS) {
        const p = PAGE_PATHS[page][locale];
        expect(trailing(p), `${page}/${locale} is ${p}`).toBe(false);
      }
    }
  });

  it('links no path with a trailing slash', () => {
    const html = [
      renderFooterColumns(EN),
      renderFooterColumns(LOCALES.es),
      renderBlogIndex(KNOWLEDGE_BASE, 'en'),
      renderBlogIndex(KNOWLEDGE_BASE, 'es'),
      renderLangToggle('home', 'en'),
      renderLangToggle('home', 'es'),
      ...['index', 'es/index', 'blog/index', 'es/blog/index'].map(pageHtml),
    ].join('\n');
    for (const m of html.matchAll(
      /href="((?:https:\/\/resumegraph\.io)?\/[^"]*)"/g,
    )) {
      const path = m[1].replace('https://resumegraph.io', '') || '/';
      expect(trailing(path), `links ${m[1]}`).toBe(false);
    }
  });

  it('keeps the sitemap free of them too', () => {
    const xml = renderSitemap();
    for (const m of xml.matchAll(/https:\/\/resumegraph\.io(\/[^<"]*)/g)) {
      expect(trailing(m[1]), `sitemap has ${m[1]}`).toBe(false);
    }
  });
});

/* ------------------------------------------------- template gallery ------ */

/* A skill group's items, one by one: chips draw them apart, lists together. */
const skillItems = (g: { items: string }) => g.items.split(/\s*[·,]\s*/);
/* React escapes the apostrophe. */
const inPaper = (text: string) => esc(text).replace(/'/g, '&#x27;');

describe('the template gallery', () => {
  const TEMPLATE_CATALOG = { TEMPLATES };
  const catalogIds = Object.keys(TEMPLATES);
  /*
   * The templates the GALLERY shows, which is the set it has panels for. The
   * catalog is larger: the app's chooser offers every template, and a panel is
   * hand-built markup held to this page's weight budget.
   */
  const ids = Object.keys(EN.templateGallery.previews);
  const locales: Locale[] = ['en', 'es'];
  const galleryFor = (locale: Locale) =>
    renderTemplateGallery(TEMPLATE_CATALOG, APP, LOCALES[locale]);

  /*
   * The gallery is a SHOP WINDOW, not the catalog: it shows the templates it
   * has panels for, and a panel is the template's own page, rendered at build
   * time, against a gzipped budget this file also asserts. What must still hold is that every panel names a
   * template the app can actually open — a card for a template that does not
   * exist advertises nothing.
   */
  /* Illustrations, not sections: a panel's "Experience" is not the page's. */
  it.each(locales)('adds no heading below the gallery label (%s)', (l) => {
    expect(galleryFor(l)).not.toMatch(/<h[4-6]\b/);
  });

  it.each(locales)('shows the templates it has panels for (%s)', (l) => {
    const previews = Object.keys(LOCALES[l].templateGallery.previews);
    const html = galleryFor(l);
    const shown = [...html.matchAll(/data-template="([a-z-]+)"/g)].map(
      (m) => m[1],
    );
    expect(shown.sort()).toEqual([...previews].sort());
    expect(previews.every((id) => catalogIds.includes(id))).toBe(true);
  });

  /* Both locales offer the same templates: a Spanish visitor who is shown one
     the English page does not offer is being sold a different product. */
  it('shows the same templates in both locales', () => {
    expect(Object.keys(LOCALES.es.templateGallery.previews).sort()).toEqual(
      Object.keys(LOCALES.en.templateGallery.previews).sort(),
    );
  });

  /*
   * Each panel is the template's own page, photographed full by
   * `tools/template-previews --site` in the page's language. A name bumped in
   * `shots.ts` without its file, or a template added with no picture, is a
   * broken image on the home page; an image heavier than this slows the band.
   */
  it.each(locales)('shows each template as its own page (%s)', (l) => {
    const html = galleryFor(l);
    const media = new URL('../public', import.meta.url);
    for (const id of ids) {
      const src = templateImagePath(id, l);
      expect(html).toContain(`src="${src}"`);
      const file = new URL(`.${src}`, `${media.href}/`);
      expect(statSync(file).size / 1024, src).toBeLessThanOrEqual(64);
    }
    /* Reserved size, so nothing shifts; decorative, the card's name says it. */
    const imgs = [...html.matchAll(/<img class="tpl__img"[^>]*>/g)].map(
      (m) => m[0],
    );
    expect(imgs).toHaveLength(ids.length);
    for (const img of imgs) {
      expect(img).toContain(`width="${TEMPLATE_IMAGE_SIZE.width}"`);
      expect(img).toContain(`height="${TEMPLATE_IMAGE_SIZE.height}"`);
      expect(img).toContain('alt=""');
      expect(img).toContain('loading="lazy"');
    }
  });

  /*
   * Every section a template can draw is present in the record. A preview that
   * omits one is a preview of a template that does not exist — and the sections
   * most likely to be skipped (certifications, a custom section, links) are
   * exactly the ones whose layout is worth showing.
   */
  it.each(locales)('covers every section the templates support (%s)', (l) => {
    const previews = LOCALES[l].templateGallery.previews;
    for (const id of ids) {
      const p = previews[id];
      expect(p.summary.length).toBeGreaterThan(0);
      expect(p.links.length).toBeGreaterThanOrEqual(1);
      expect(p.experience.length).toBeGreaterThanOrEqual(3);
      expect(p.education.length).toBeGreaterThanOrEqual(1);
      expect(p.skills.length).toBeGreaterThanOrEqual(3);
      expect(p.certifications.length).toBeGreaterThanOrEqual(1);
      expect(p.custom.length).toBeGreaterThanOrEqual(1);
      for (const sec of p.custom) {
        expect(sec.heading.length).toBeGreaterThan(0);
        expect(sec.entries.length).toBeGreaterThanOrEqual(1);
      }
    }
  });

  /* The full density draws them all; the concise panel deliberately does not. */
  it.each(locales)('draws every section at full density (%s)', (l) => {
    const copy = LOCALES[l];
    const previews = copy.templateGallery.previews;
    for (const id of ids) {
      const p = previews[id];
      const full = renderTemplatePaper(id, p, copy.lang);
      expect(full).toContain(inPaper(p.links[0].label));
      expect(full).toContain(inPaper(p.certifications[0]));
      expect(full).toContain(inPaper(p.custom[0].heading));
      expect(full).toContain(inPaper(p.custom[0].entries[0].title));
      expect(full).toContain(inPaper(p.education[0].school));
      for (const g of p.skills)
        for (const item of skillItems(g)) expect(full).toContain(inPaper(item));
    }
  });

  /*
   * Depth, asserted as a floor rather than left to taste. A panel showing one
   * role and a skills line is a layout sample; a resume that stops half way
   * down the page reads as an empty document, which is the opposite of what
   * this section is for.
   */
  it.each(locales)('shows a full document, not a fragment (%s)', (l) => {
    const previews = LOCALES[l].templateGallery.previews;
    for (const id of ids) {
      const p = previews[id];
      expect(p.experience.length).toBeGreaterThanOrEqual(3);
      expect(p.education.length).toBeGreaterThanOrEqual(1);
      expect(p.skills.length).toBeGreaterThanOrEqual(3);
      const bullets = p.experience.reduce((n, e) => n + e.bullets.length, 0);
      expect(bullets).toBeGreaterThanOrEqual(4);
    }
  });

  /* Four renderings of one person would show the templates and say nothing
     about whose resume they are for. */
  it.each(locales)('gives each template a different candidate (%s)', (l) => {
    const previews = LOCALES[l].templateGallery.previews;
    const names = ids.map((id) => previews[id].name);
    expect(new Set(names).size).toBe(ids.length);
    const roles = ids.map((id) => previews[id].role);
    expect(new Set(roles).size).toBe(ids.length);
  });

  it.each(locales)('deep-links the app by template id (%s)', (l) => {
    const html = galleryFor(l);
    const links = [
      ...html.matchAll(/href="([^"]*[?&](?:amp;)?template=[^"]*)"/g),
    ].map((m) => m[1].replace(/&amp;/g, '&'));
    expect(links).toHaveLength(ids.length);
    for (const href of links) {
      expect(href.startsWith(`${APP}/try?template=`)).toBe(true);
      const id = new URL(href).searchParams.get('template');
      /* The id must be one the editor will accept, not merely a string. */
      expect(TemplateIdSchema.safeParse(id).success).toBe(true);
    }
  });

  /*
   * The action exists in the markup unconditionally. A hover-only control is
   * unreachable for most traffic to a job-search site, and Google indexes
   * mobile-first — so the reveal may DECORATE the action, never create it.
   */
  it.each(locales)('carries the action without hover (%s)', (l) => {
    const html = galleryFor(l);
    const actions = [...html.matchAll(/class="tpl__pick[^"]*"/g)];
    expect(actions).toHaveLength(ids.length);
    expect(html).not.toContain(':hover');
  });

  /* Distinct link text per panel, or a screen reader hears "Select Template"
     four times with nothing to tell them apart. */
  it.each(locales)('names the template in each action (%s)', (l) => {
    const html = galleryFor(l);
    for (const id of ids) {
      expect(html).toContain(esc(TEMPLATES[id as keyof typeof TEMPLATES].name));
    }
  });

  it.each(locales)('draws papers with no live links (%s)', (l) => {
    for (const id of ids) {
      const html = renderTemplatePaper(
        id,
        LOCALES[l].templateGallery.previews[id],
        l,
      );
      expect(html).not.toMatch(/<a\b|\shref=|tabindex/);
      expect(html).not.toMatch(/<h[1-6]\b/);
    }
  });

  /* The card names the template and badges it; the searchable description
     belongs on a page that can carry a URL. */
  it.each(locales)('labels each card with the template name (%s)', (l) => {
    const html = galleryFor(l);
    for (const id of ids) {
      const name = TEMPLATES[id as keyof typeof TEMPLATES].name;
      /* The name, linking to the template's own example page. */
      expect(html).toContain(
        `<h3 class="tpl__title"><a class="tpl__name" href="${
          PAGE_PATHS[`example:${id}`][l]
        }">${name}</a></h3>`,
      );
    }
  });

  /*
   * The badge is DERIVED. A template earns it by declaring format guarantees in
   * `libs/core`; one that declared none would show none. That keeps the page
   * from claiming an ATS guarantee the catalog does not make — which is the
   * whole reason the `ats` array is written for a candidate to read.
   */
  it.each(locales)('badges every template that guarantees format (%s)', (l) => {
    const badge = LOCALES[l].templateGallery.atsBadge;
    const html = galleryFor(l);
    const badged = [...html.matchAll(/class="tpl__badge"/g)].length;
    const guaranteeing = ids.filter(
      (id) => TEMPLATES[id as keyof typeof TEMPLATES].ats.length > 0,
    ).length;
    expect(badged).toBe(guaranteeing);
    expect(html).toContain(`>${esc(badge)}</a>`);
  });

  /*
   * The badge is the section's only INDEXABLE outbound link. Select Template
   * goes to app.resumegraph.io, which serves `noindex, nofollow`, so without
   * this the whole band is a crawl dead end — and the article it points at had
   * exactly one inbound link before this.
   */
  it.each(locales)(
    'points the badge at the article that proves it (%s)',
    (l) => {
      const html = galleryFor(l);
      const target = articlePath('ats-format', l);
      const links = [
        ...html.matchAll(/class="tpl__badge" href="([^"]+)"/g),
      ].map((m) => m[1]);
      expect(links).toHaveLength(ids.length);
      for (const href of links) expect(href).toBe(target);
      /* Named for a screen reader: four identical "ATS-safe" links otherwise. */
      for (const id of ids) {
        const name = TEMPLATES[id as keyof typeof TEMPLATES].name;
        expect(html).toContain(
          esc(LOCALES[l].templateGallery.atsBadgeFor(name)),
        );
      }
    },
  );

  /* The lede carries the phrases a candidate actually searches for. The cards
     show only names, so this is where the section states what these ARE. */
  it.each(locales)('names the template kinds in the lede (%s)', (l) => {
    const lede = LOCALES[l].templateGallery.lede;
    const wanted =
      l === 'es'
        ? ['una columna', 'dos columnas', 'ATS', 'ejecutiva']
        : ['single-column', 'two-column', 'ats', 'executive'];
    for (const w of wanted) {
      expect(lede.toLowerCase()).toContain(w.toLowerCase());
    }
  });

  it('shows no badge for a template that guarantees nothing', () => {
    /* A real id, so it has a layout — with the guarantees taken away, and the
       gallery narrowed to the one panel this catalog can name. */
    const html = renderTemplateGallery(
      { TEMPLATES: { harvard: { name: 'Harvard', ats: [] } } },
      APP,
      {
        ...EN,
        templateGallery: {
          ...EN.templateGallery,
          previews: { harvard: EN.templateGallery.previews['harvard'] },
        },
      } as typeof EN,
    );
    expect(html).not.toContain('tpl__badge');
  });

  /*
   * The row breaks out of the page container to full viewport width. That is
   * only safe alongside `overflow-x: clip` on the body: a 50vw breakout is
   * marginally wider than the content box whenever a classic scrollbar is
   * present, and without the guard the whole PAGE gains a horizontal scrollbar.
   * The two belong together, so they are asserted together — and `clip` rather
   * than `hidden`, which would create a scroll container and kill the sticky
   * masthead.
   */
  it('breaks out to full width only with the overflow guard', () => {
    const css = readFileSync(new URL('./site.css', import.meta.url), 'utf8');
    expect(css).toContain('margin-inline: calc(50% - 50vw)');
    expect(css).toMatch(/body \{[\s\S]*?overflow-x: clip;/);
    expect(css).not.toMatch(/body \{[\s\S]*?overflow-x: hidden;/);
  });

  it('confines the hover treatment to pointers that can hover', () => {
    const css = readFileSync(new URL('./site.css', import.meta.url), 'utf8');
    const guarded = css.slice(css.indexOf('.tpls {'));
    const hoverRules = guarded.indexOf('.tpl__frame:hover');
    const mediaGuard = guarded.indexOf('@media (hover: hover)');
    expect(mediaGuard).toBeGreaterThan(-1);
    /* The hover rules must come AFTER the guard opens, i.e. be inside it. */
    expect(hoverRules).toBeGreaterThan(mediaGuard);
  });

  it('introduces no inline style or script', () => {
    for (const l of locales) {
      const html = galleryFor(l);
      expect(html).not.toContain('<script');
      expect(html).not.toContain('<style');
      expect(html).not.toMatch(/\sstyle="/);
    }
  });

  /*
   * The people in these panels are invented. Publishing structured data that
   * described them as real would be a false claim to a search engine, which is
   * the opposite of what the gallery is for.
   */
  it('publishes no structured data about a preview candidate', () => {
    for (const l of locales) {
      const ld = renderStructuredData(catalog, APP, LOCALES[l]);
      const previews = LOCALES[l].templateGallery.previews;
      for (const id of ids) {
        expect(ld).not.toContain(previews[id].name);
      }
      expect(ld).not.toContain('"Person"');
    }
  });

  /*
   * Budgeted, not hoped for. This markup is inline on the most important page
   * on the site, so it is paid for on every view and never cached separately —
   * and the home page is the one whose Core Web Vitals Search Console reports.
   *
   * 14 KB since the panels became the real templates (#113): about 13 KB per locale. A new template means revisiting this on purpose.
   */
  it.each(locales)('stays inside its weight budget (%s)', (l) => {
    const bytes = gzipSync(Buffer.from(galleryFor(l), 'utf8'), {
      level: 9,
    }).length;
    expect(bytes).toBeLessThanOrEqual(14 * 1024);
  });

  /* What `papers.css` links: the shared sheet and one per shown template. */
  const paperSheets = () =>
    [
      ...readFileSync(
        new URL('./papers.css', import.meta.url),
        'utf8',
      ).matchAll(/@import '([^']+)'/g),
    ].map((m) => m[1] as string);

  /*
   * The templates' stylesheet: its own files, only where a paper is, and budgeted.
   *
   * 16 KB since the template-fidelity pass: the skills grid, contact icons and
   * each template matched to its reference took it from 10.8 KB to 15.4 KB.
   * 26 KB since resumekit 0.7.0's fourteen templates joined the gallery and
   * the example pages: 24.4 KB for thirty-one templates, cached, and linked
   * only by the pages that draw a paper.
   * 32 KB since resumekit 0.8.0's ten templates joined: 30.3 KB for
   * forty-one, on the same pages and cached the same way.
   * 40 KB since resumekit 0.9.1's ten templates joined: 37.4 KB for
   * fifty-one, on the same pages and cached the same way.
   * Measured over what the site links — the catalog's other templates ship in
   * files of their own that no page here imports.
   */
  it('keeps the templates’ stylesheet within its budget', () => {
    const require = createRequire(import.meta.url);
    const css = paperSheets()
      .map((spec) => readFileSync(require.resolve(spec), 'utf8'))
      .join('\n');
    expect(gzipSync(css, { level: 9 }).length).toBeLessThanOrEqual(40 * 1024);
  });

  /* A panel without its template's sheet is an unstyled paper; a sheet without a panel is weight. */
  it('links the stylesheet of exactly the templates it shows', () => {
    const linked = paperSheets()
      .map((spec) => /\/templates\/([a-z-]+)\.css$/.exec(spec)?.[1])
      .filter((id): id is string => id !== undefined);
    expect(paperSheets()).toContain('@resumekit/static/templates.css');
    expect(linked.sort()).toEqual(
      Object.keys(EN.templateGallery.previews).sort(),
    );
  });

  it('links the templates’ stylesheet only where a paper appears', () => {
    const withPaper = [
      'index.html',
      'es/index.html',
      'resume-examples/index.html',
      'es/ejemplos-de-curriculum/index.html',
      'shells/example.en.html',
      'shells/example.es.html',
    ];
    const without = [
      'privacy/index.html',
      'terms/index.html',
      'affiliates/index.html',
      'blog/index.html',
      'back-to-work/index.html',
      'cover-letter-guide/index.html',
      '404.html',
    ];
    const read = (f: string) =>
      readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    for (const f of withPaper) expect(read(f)).toContain('/src/papers.css');
    for (const f of without) expect(read(f)).not.toContain('papers.css');
    const site = readFileSync(new URL('./site.css', import.meta.url), 'utf8');
    expect(site).not.toMatch(/\.tp(--|__)/);
  });

  /* A paper is styled by its template alone: no site rule may match inside one. */
  it('lets no site rule reach into a paper', async () => {
    const { JSDOM } = await import('jsdom');
    const css = readFileSync(new URL('./site.css', import.meta.url), 'utf8');
    const examples = { TEMPLATES } as unknown as ExampleCatalog;
    const body = `
      <main>
        <div class="hero__figure">${renderHeroDemo()}</div>
        <section class="section section--center">${galleryFor('en')}</section>
        <article class="legal">
          ${renderExample(examples, 'meridian', 'en', APP)}
          ${renderExamplesIndex(examples, 'en')}
        </article>
      </main>`;
    const { document } = new JSDOM(
      `<!doctype html><style>${css}</style>${body}`,
    ).window;
    expect(document.querySelectorAll('.tp *').length).toBeGreaterThan(1000);
    const selectors = (rules: CSSRuleList): string[] =>
      [...rules].flatMap((r) =>
        'selectorText' in r
          ? (r as CSSStyleRule).selectorText.split(',')
          : 'cssRules' in r
            ? selectors((r as CSSGroupingRule).cssRules)
            : [],
      );
    /* Deliberate: reduced motion, and the demo's highlighted rewrite. */
    const deliberate = new Set([
      '.demo *',
      '.demo *::before',
      '.demo__sheet .tpl-exec__entry:first-of-type .tpl-bullet:nth-child(-n + 2)',
    ]);
    const leaks = selectors(document.styleSheets[0]!.cssRules).filter(
      (selector) => {
        if (deliberate.has(selector.trim())) return false;
        const plain = selector.replace(/::?(before|after|marker)\b.*/, '');
        try {
          return [...document.querySelectorAll(plain)].some(
            (el) => el.closest('.tp') !== null && !el.classList.contains('tp'),
          );
        } catch {
          return false;
        }
      },
    );
    expect(leaks).toEqual([]);
  }, 30_000);

  /* The heading says every template is ATS-safe; the catalog must agree. */
  it('claims ATS-safe only because every template declares it', () => {
    for (const t of Object.values(TEMPLATES)) {
      expect(t.ats.length).toBeGreaterThan(0);
    }
  });

  /*
   * The heading says every template SHOWN is easy for hiring software to read.
   * The catalog also holds designs that say plainly they are not, and those
   * may be offered in the app but never under this heading.
   */
  it('shows no template that discloses it is not built for screening', () => {
    for (const id of ids) {
      const ats = TEMPLATES[id as keyof typeof TEMPLATES].ats.join(' ');
      expect(ats, id).not.toMatch(/not built for screening/i);
    }
  });
});

/* ------------------------------------------------- hero, proof, order ---- */

describe('the hero reassurance line', () => {
  const locales: Locale[] = ['en', 'es'];

  /*
   * The bug this exists for: the hero read "Free for 3 a month" while
   * `PLANS.free.limit` was 1 and the generated FAQ below it said "one". The
   * only copy on the page that was not rendered from the catalog was the only
   * copy that was wrong.
   */
  /*
   * It states NO allowance. The line read "Free for 3 a month" while
   * `PLANS.free.limit` was 1 and the FAQ said "one" — so the figure is gone
   * from here entirely and lives in the pricing grid, which renders it from the
   * catalog and cannot drift.
   */
  it.each(locales)('quotes no allowance in the hero (%s)', (l) => {
    const line = renderHeroTrust(LOCALES[l]);
    const numbers = (line.match(/\d+/g) ?? []).map(Number);
    /* The only number allowed here is the ten-minute claim. */
    expect(numbers.every((n) => n === 10)).toBe(true);
  });

  it.each(['index', 'es/index'])(
    '%s renders the line rather than hard-coding it',
    (name) => {
      const html = pageHtml(name);
      expect(html).toContain('<!--HERO_TRUST-->');
      /*
       * No allowance may be typed into the page at all — not beside the
       * marker, and not in the metadata either. The meta description carried
       * the same wrong "3" and that is the copy Google prints in the result,
       * so it was claiming an allowance the meter would refuse before anyone
       * had even clicked.
       */
      expect(html).not.toMatch(/\b[2-9]\s*(?:free|gratis)\b/i);
      expect(html).not.toMatch(/Free for \d+ a month/i);
    },
  );
});

describe('the proof band', () => {
  const locales: Locale[] = ['en', 'es'];

  it.each(locales)('states the three honesty claims (%s)', (l) => {
    const html = renderProof(KNOWLEDGE_BASE, LOCALES[l]);
    expect(LOCALES[l].proof).toHaveLength(3);
    for (const item of LOCALES[l].proof) {
      expect(html).toContain(esc(item.title));
      expect(html).toContain(esc(item.body));
    }
  });

  it.each(locales)('counts the rulebook it is handed (%s)', (l) => {
    const areas = new Set(KNOWLEDGE_BASE.rules.map((r) => r.dimension)).size;
    expect(renderProof(KNOWLEDGE_BASE, LOCALES[l])).toContain(
      esc(LOCALES[l].rules.count(KNOWLEDGE_BASE.rules.length, areas)),
    );
  });

  /* It stands where a testimonial normally would, and must never become one. */
  it.each(locales)('claims nothing about other customers (%s)', (l) => {
    const html = renderProof(KNOWLEDGE_BASE, LOCALES[l]).toLowerCase();
    for (const banned of [
      'users',
      'usuarios',
      'customers',
      'clientes',
      'rated',
      'trusted by',
      'reviews',
    ]) {
      expect(html).not.toContain(banned);
    }
  });
});

describe('the order of the page', () => {
  /*
   * Problem → how → proof → templates → pricing.
   *
   * The templates band used to sit between the problem and the solution, which
   * broke the argument at its weakest joint: the reader met the output before
   * knowing what produced it. Proof sits after "how" because that is where the
   * doubt is — an AI has just been shown rewriting their resume — and it is
   * above the price rather than in the FAQ below it.
   *
   * What comes after the match — the letter, translation, the PDF — follows the
   * templates: it is for a reader already sold on matching, and it is what the
   * price below it buys.
   *
   * The career profile follows the proof: the same honesty, applied across
   * every application — and the reason the second one is faster.
   *
   * The tracker follows what is included: it is what happens once the
   * application has gone out, and, free on every plan, it reassures the
   * reader just before the price.
   */
  it.each([
    ['index', ['problem', 'how', 'templates', 'proof', 'pricing', 'faq']],
    [
      'es/index',
      ['problema', 'como', 'plantillas', 'prueba', 'precios', 'faq'],
    ],
  ])('%s puts the argument in order', (name, expected) => {
    const html = pageHtml(name);
    const found = [...html.matchAll(/<section[^>]*id="([^"]+)"/g)].map(
      (m) => m[1],
    );
    expect(found).toEqual(expected);
  });
});

/* --------------------------------------------------------- subscribe ---- */

describe('the subscribe band', () => {
  const locales: Locale[] = ['en', 'es'];
  const URL_ = 'https://buttondown.email/api/emails/embed-subscribe/example';

  /*
   * The property that matters: a form whose action is a guess would take an
   * address, post it into nothing, and tell the visitor it worked. On a page
   * arguing that it does not invent things, that is worse than no band.
   */
  it('renders nothing when no destination is configured', () => {
    for (const l of locales) {
      expect(renderSubscribe(null, LOCALES[l])).toBe('');
    }
    expect(resolveSubscribeUrl(undefined)).toBeNull();
    expect(resolveSubscribeUrl('')).toBeNull();
    expect(resolveSubscribeUrl('   ')).toBeNull();
  });

  it('refuses a destination that is not https', () => {
    expect(() => resolveSubscribeUrl('http://example.com')).toThrow();
    expect(() => resolveSubscribeUrl('javascript:alert(1)')).toThrow();
  });

  it.each(locales)('posts to the configured destination (%s)', (l) => {
    const html = renderSubscribe(URL_, LOCALES[l]);
    expect(html).toContain(`action="${URL_}"`);
    expect(html).toContain('method="post"');
    /* The browser validates; there is no script here to do it. */
    expect(html).toContain('type="email"');
    expect(html).toContain('required');
    expect(html).not.toContain('<script');
    expect(html).not.toMatch(/\son[a-z]+=/);
  });

  it.each(locales)('labels the field for a screen reader (%s)', (l) => {
    const html = renderSubscribe(URL_, LOCALES[l]);
    const c = LOCALES[l].subscribe;
    expect(html).toContain('for="sub-email"');
    expect(html).toContain('id="sub-email"');
    expect(html).toContain(esc(c.label));
    /* A placeholder is not a label. Both are present, and they differ. */
    expect(c.placeholder).not.toBe(c.label);
    for (const part of [c.title, c.body, c.cta, c.note]) {
      expect(html).toContain(esc(part));
    }
  });

  /*
   * The CSP is static and cannot read the environment, so the destination and
   * the policy that permits it are two separate edits. This is the test that
   * fails when only one of them is made — otherwise the form would render,
   * look right, and be blocked by the browser on submit with nothing in the UI
   * to say so.
   */
  it('is permitted by the marketing CSP', () => {
    const cfg = JSON.parse(
      readFileSync(new URL('../../../firebase.json', import.meta.url), 'utf8'),
    ) as {
      hosting: {
        target?: string;
        headers?: { headers: { key: string; value: string }[] }[];
      }[];
    };
    const site = cfg.hosting.find((h) => h.target === 'marketing');
    const csp = site?.headers
      ?.flatMap((h) => h.headers)
      .find((h) => h.key === 'Content-Security-Policy')?.value;
    expect(csp).toBeDefined();
    const formAction = /form-action ([^;]+);/.exec(csp ?? '')?.[1] ?? '';
    expect(formAction).not.toBe("'none'");
    expect(formAction).toContain(new URL(URL_).origin);
    /* Nothing may open a socket from these pages but the analytics endpoint. */
    expect(csp).toContain('connect-src https://gateway.umami.is;');
  });
});

describe('the footer payment marks', () => {
  it.each(['en', 'es'] as const)(
    'names every method, with no remote image (%s)',
    (l) => {
      const html = renderPayMarks(LOCALES[l]);
      for (const name of [
        'Visa',
        'Mastercard',
        'American Express',
        'PayPal',
        '3-D Secure',
      ]) {
        expect(html).toContain(`<span class="pay-marks__sr">${name}</span>`);
      }
      expect(html).toContain(esc(LOCALES[l].payMarks.heading));
      expect(html).not.toMatch(/<img|https?:\/\//);
    },
  );
});

describe('the product screens stay light', () => {
  /* Screens are the page's only images, and the page's speed is an asset. */
  const media = new URL('../public/media/', import.meta.url);
  const shots = readdirSync(media).filter((f) => f.startsWith('shot-'));
  const size = (f: string) => statSync(new URL(f, media)).size;

  it('holds the hero under 120 KB and each chapter under 90 KB', () => {
    expect(shots).toHaveLength(12);
    for (const f of shots) {
      const limit = f.startsWith('shot-board-') ? 120 : 90;
      expect(size(f) / 1024, f).toBeLessThanOrEqual(limit);
    }
  });

  /*
   * `/media/**` is immutable, so a recaptured screen ships under a new name
   * (`shots.ts`). A name bumped without its file is a broken image on the page.
   */
  it.each(Object.keys(LOCALES) as Locale[])(
    'ships every screen the page names (%s)',
    (l) => {
      const copy = LOCALES[l];
      const html = [
        renderHeroShot(copy),
        renderStory(copy),
        renderStructuredData(catalog, APP, copy),
        renderSitemap(),
      ].join('');
      const named = new Set(
        [...html.matchAll(/\/media\/(shot-[\w-]+\.webp)/g)].map((m) => m[1]),
      );
      expect(named.size).toBeGreaterThan(0);
      for (const f of named) expect(shots, f).toContain(f);
    },
  );
});

describe('the masthead menus', () => {
  it.each(Object.keys(LOCALES) as Locale[])(
    'links only to pages and chapters that exist (%s)',
    (l) => {
      const copy = LOCALES[l];
      const paths = Object.values(PAGE_PATHS).map((p) => p[l] as string);
      const chapters = copy.story.chapters.map((c) => c.id);
      const hrefs = [
        ...copy.menu.groups.flatMap((g) => g.items.map((i) => i.href)),
        copy.menu.pricing.href,
      ].filter((href) => href.startsWith('/'));
      for (const href of hrefs) {
        const [path = '', hash] = href.split('#');
        expect(paths, href).toContain(path.split('?')[0]);
        if (hash && !/^(pricing|precios)$/.test(hash)) {
          expect(chapters, href).toContain(hash);
        }
      }
    },
  );
});

describe('the story steps arrive from alternating sides', () => {
  const css = readFileSync(
    new URL('./site.css', import.meta.url),
    'utf8',
  ).replace(/\/\*[\s\S]*?\*\//g, '');

  /* Every style rule in source order, with the at-rules that enclose it. */
  const rules: { within: string; selector: string; body: string }[] = [];
  const open: string[] = [];
  let text = '';
  for (const token of css.split(/([{}])/)) {
    if (token === '{') {
      open.push(text.slice(text.lastIndexOf(';') + 1).trim());
      text = '';
    } else if (token === '}') {
      const selector = open.pop() ?? '';
      if (!selector.startsWith('@')) {
        rules.push({ within: open.join(' '), selector, body: text });
      }
      text = '';
    } else {
      text = token;
    }
  }

  const moves = (selector: string) =>
    /\.story__(copy|shot)(?![\w-])/.test(selector);
  const entrance = rules.findIndex(
    (r) => moves(r.selector) && /animation:\s*story-enter/.test(r.body),
  );

  /*
   * Its starting state is invisible. Outside either block, a visitor who asked
   * for stillness, or whose browser cannot drive it, could be left without the
   * story — and no rendering assertion available here would see it.
   */
  it('moves only for a visitor who allows it, in a browser that can', () => {
    const rule = rules[entrance];
    expect(rule?.selector).toContain('.story__copy');
    expect(rule?.selector).toContain('.story__shot');
    expect(rule?.within).toContain('prefers-reduced-motion: no-preference');
    expect(rule?.within).toContain('@supports (animation-timeline: view())');
  });

  it('turns the direction around on even steps', () => {
    const side = (selector: string) =>
      rules
        .filter((r) => r.selector === selector)
        .map((r) => /--story-side:\s*(-?1)/.exec(r.body)?.[1])
        .find(Boolean);
    expect(side('.story__card')).toBe('-1');
    expect(side('.story__card:nth-child(even)')).toBe('1');
  });

  it('is not cancelled by a later rule', () => {
    const later = rules
      .slice(entrance + 1)
      .filter((r) => moves(r.selector) && /animation/.test(r.body));
    expect(entrance).toBeGreaterThan(-1);
    expect(later).toEqual([]);
  });
});
