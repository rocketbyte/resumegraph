import type {
  BillingTerm,
  PlanDetails,
  PlanId,
  PlanTerm,
  TermSaving,
} from '@cvgs/core';
import { creditsUrl, planUrl } from './app-url.js';
import {
  DESCRIPTION,
  faqEntries,
  PRODUCT_NAME,
  SITE_URL,
  STEPS,
  TRANSFORM,
} from './content.js';

/**
 * Every section of the page that is derived from data rather than typed into the
 * HTML: pricing from the plan catalog, the FAQ from one array, and the
 * structured data from both.
 *
 * These run in `vite.config.mts` at **build time** and their output is baked
 * into `index.html`, so a crawler, a link preview, and a visitor whose scripts
 * never run all see the same content. Nothing here executes in the browser.
 */

/**
 * What these renderers need from `@cvgs/core`, passed in rather than imported.
 *
 * Nx loads `vite.config.mts` while computing the project graph — before any
 * project is built — and a static import of `@cvgs/core` there resolves to the
 * package's `dist` entry, which does not exist on a clean checkout. Taking the
 * catalog as an argument keeps the package out of the config's load-time graph.
 */
export interface PricingCatalog {
  PLANS: Record<PlanId, PlanDetails>;
  /** One price for one credit, plus the minimum a purchase may name. */
  CREDITS: {
    name: string;
    unit_price_cents: number;
    currency: string;
    min_quantity: number;
    grants: string;
    includes: readonly string[];
  };
  formatPrice: (cents: number, currency?: string) => string;
  /**
   * Cheapest first, and which plan to emphasize — both decided by the catalog
   * (#26). This page used to iterate declaration order and hardcode `pro` as the
   * featured card, so a pricing change could reorder the grid without anyone
   * touching it, and the in-app picker could emphasize a different plan than the
   * page that sold it.
   *
   * `offeredPlans` and not `orderedPlans`: a retired plan is still enforced for
   * the people who hold it, and must never be advertised to somebody who could
   * then try to buy it.
   */
  offeredPlans: () => { id: PlanId; details: PlanDetails }[];
  orderedTerms: (plan: PlanId) => { term: BillingTerm; details: PlanTerm }[];
  defaultTerm: (plan: PlanId) => BillingTerm | undefined;
  /** Derived, never typed — see `design.md` E2. */
  termSaving: (plan: PlanId, term: BillingTerm) => TermSaving | null;
}

/**
 * Escapes text destined for HTML. This content is repo-authored, but it is being
 * rendered into markup — trusting provenance a future contributor may not
 * preserve is how an injection gets in.
 */
export function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ---------------------------------------------------------------- pricing -- */

/**
 * A leading quantity, brought forward out of the muted prose around it.
 *
 * Every plan lists nearly the same sentences, so the difference between them is
 * a number — and in uniform text that number was the least visible thing on the
 * card. Applied at RENDER, never in the catalog: `plans.spec.ts` asserts the
 * advertised line equals the enforced cap exactly, and markup inside the string
 * would break the equality that keeps the card and the meter honest.
 *
 * Escaped first, then wrapped, so the emphasis cannot be a way to smuggle
 * markup in through catalog copy.
 */
function emphasiseFigure(item: string): string {
  const safe = esc(item);
  const match = /^(\d[\d,]*)\s+(.+)$/.exec(safe);
  const inner = match
    ? `<strong class="plan__figure">${match[1]}</strong> ${match[2]}`
    : safe;
  /*
   * ONE element, always — the `<li>` is a two-column grid (tick, text), and a
   * bare text run beside the `<strong>` becomes an ANONYMOUS grid item. That
   * made three items where the template has two columns, so the sentence
   * overflowed into the next row under the tick and wrapped at 1.35rem: one
   * word per line, down the whole card.
   *
   * Wrapped in both branches rather than only the emphasised one, so the two
   * cases cannot drift into different box models.
   */
  return `<span>${inner}</span>`;
}

function includes(items: readonly string[]): string {
  return items
    .map(
      (item) => `<li>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" /></svg>
              ${emphasiseFigure(item)}
            </li>`,
    )
    .join('\n            ');
}

/** Tab labels. Title case, because these are controls rather than prose. */
const TERM_TABS: Record<BillingTerm, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  annual: 'Annual',
};

/**
 * One term's figures, as a panel the term tabs reveal.
 *
 * Every term's panel is rendered into the page; CSS shows the one whose radio
 * is checked. That is what lets a statically built page carry a real control:
 * nothing is computed at click time because nothing needs to be — all three
 * answers are already here.
 */
function termPanel(
  id: PlanId,
  plan: PlanDetails,
  catalog: PricingCatalog,
  entry: { term: BillingTerm; details: PlanTerm },
  appUrl: string,
): string {
  const { formatPrice } = catalog;
  const { term, details } = entry;
  const saving = catalog.termSaving(id, term);
  const every = details.months === 1 ? 'month' : `${details.months} months`;

  /*
   * The monthly panel states why it shows no saving rather than leaving a gap.
   * It is also the honest framing: monthly is the baseline the other terms are
   * measured against, which is exactly how `termSaving` computes them.
   */
  const savingLine = saving
    ? `<p class="plan__saving">Saves ${esc(formatPrice(saving.saved_cents, plan.currency))} (${saving.saved_percent.toFixed(0)}%) against paying monthly</p>`
    : `<p class="plan__saving plan__saving--base">The rate the other terms are measured against.</p>`;

  return `<div class="plan__panel" data-panel="${esc(term)}">
            <p class="plan__price">
              <span class="plan__amount">${esc(formatPrice(details.per_month_cents, plan.currency))}</span>
              <span class="plan__cadence">/ month</span>
            </p>
            <p class="plan__billed">${esc(formatPrice(details.billed_cents, plan.currency))} billed every ${every}</p>
            ${savingLine}
          </div>`;
}

/**
 * One plan card.
 *
 * A plan sold by several terms carries them as **tabs the visitor can actually
 * use** — built from radio inputs and revealed by CSS, so the control works on a
 * page that runs no script. Each term states its per-month rate together with
 * the amount actually billed, because quoting a per-month figure for a charge
 * that is not monthly is the deception both surfaces exist to avoid.
 *
 * Each term also carries its own call to action, addressing that term, so the
 * choice made here survives the trip into the application.
 */
function planCard(
  id: PlanId,
  plan: PlanDetails,
  catalog: PricingCatalog,
  appUrl: string,
  defaultTerm: BillingTerm | undefined,
  terms: { term: BillingTerm; details: PlanTerm }[],
): string {
  const { formatPrice } = catalog;
  const featured = plan.featured;
  const btn = `btn ${featured ? 'btn--primary' : 'btn--secondary'} btn--block`;

  /* A plan sold at one flat price has no term to choose. */
  if (!terms.length) {
    return `<article class="plan${featured ? ' plan--featured' : ''}" data-plan="${esc(id)}">
          ${featured ? '<span class="plan__flag">Most popular</span>' : ''}
          <div class="plan__head">
            <h3 class="plan__name">${esc(plan.name)}</h3>
            <p class="plan__tagline">${esc(plan.tagline)}</p>
          </div>
          <div class="plan__panel plan__panel--flat">
            <p class="plan__price">
              <span class="plan__amount">${esc(formatPrice(plan.price_cents, plan.currency))}</span>
              <span class="plan__cadence">/ ${esc(plan.cadence)}</span>
            </p>
          </div>
          <ul class="plan__includes">
            ${includes(plan.includes)}
          </ul>
          <a class="${btn}" href="${esc(planUrl(appUrl, id))}"
            >Start on ${esc(plan.name)}</a
          >
        </article>`;
  }

  /*
   * A fieldset of radios, not ARIA tabs. ARIA tabs promise a script that
   * manages panels and focus; there is none here. A radio group is what this
   * actually is — native grouping, native arrow-key navigation, and it works
   * with scripting disabled.
   */
  const tabs = terms
    .map(
      ({ term }) => `<label class="plan__term" data-term="${esc(term)}">
              <input
                class="plan__term-input"
                type="radio"
                name="term-${esc(id)}"
                value="${esc(term)}"${term === defaultTerm ? ' checked' : ''}
              />
              <span>${esc(TERM_TABS[term])}</span>
            </label>`,
    )
    .join('\n            ');

  const panels = terms
    .map((entry) => termPanel(id, plan, catalog, entry, appUrl))
    .join('\n          ');

  /* One call to action per term, each addressing the term it belongs to. */
  const ctas = terms
    .map(
      ({ term }) => `<div class="plan__cta" data-panel="${esc(term)}">
            <a class="${btn}" href="${esc(planUrl(appUrl, id, term))}"
              >Start on ${esc(plan.name)}</a
            >
          </div>`,
    )
    .join('\n          ');

  return `<article class="plan${featured ? ' plan--featured' : ''}" data-plan="${esc(id)}">
          ${featured ? '<span class="plan__flag">Most popular</span>' : ''}
          <div class="plan__head">
            <h3 class="plan__name">${esc(plan.name)}</h3>
            <p class="plan__tagline">${esc(plan.tagline)}</p>
          </div>
          <fieldset class="plan__terms">
            <legend class="sr-only">Billing period for ${esc(plan.name)}</legend>
            ${tabs}
          </fieldset>
          ${panels}
          <ul class="plan__includes">
            ${includes(plan.includes)}
          </ul>
          ${ctas}
        </article>`;
}

/**
 * Buying resumes outright, rendered beside the subscriptions but distinct.
 *
 * Deliberately NOT a calculator. This page is built to static HTML and runs no
 * script, so a slider here would move without a total following it — a control
 * that looks live and is not is worse than a sentence. It states the unit price,
 * what a credit grants, and the minimum, then links to the page that can
 * actually compute.
 */
function creditsCard(catalog: PricingCatalog, ctaHref: string): string {
  const { CREDITS, formatPrice } = catalog;
  return `<article class="plan plan--oneoff" data-credits="unit">
          <span class="plan__flag plan__flag--oneoff">No subscription</span>
          <h3 class="plan__name">${esc(CREDITS.name)}</h3>
          <p class="plan__price">
            <span class="plan__amount">${esc(formatPrice(CREDITS.unit_price_cents, CREDITS.currency))}</span>
            <span class="plan__cadence">per resume</span>
          </p>
          <p class="plan__billed">Buy as many as you need, from ${CREDITS.min_quantity} up. You pay once.</p>
          <ul class="plan__includes">
            ${includes(CREDITS.includes)}
          </ul>
          <a class="btn btn--secondary btn--block" href="${esc(ctaHref)}"
            >Choose how many</a
          >
        </article>`;
}

/**
 * The pricing grid. Generated so the page can never advertise a price or an
 * allowance the product does not honor — the same discipline the in-app plans
 * page follows.
 *
 * The call to action leads INTO the app rather than starting a checkout: this
 * page holds no session, so it does not know who the visitor is and has no
 * account to attach a purchase to. What it CAN do is name the entry the visitor
 * chose, so the app page opens with it selected instead of asking again.
 *
 * Order, emphasis, and which plans may be shown at all come from the catalog, so
 * this renderer has no opinion about which plan matters and cannot advertise one
 * that has been retired from sale.
 */
export function renderPricing(catalog: PricingCatalog, appUrl: string): string {
  const cards = catalog
    .offeredPlans()
    .map(({ id, details }) =>
      planCard(
        id,
        details,
        catalog,
        appUrl,
        catalog.defaultTerm(id),
        catalog.orderedTerms(id),
      ),
    )
    .join('\n        ');
  return `<div class="plans">
        ${cards}
        ${creditsCard(catalog, creditsUrl(appUrl, catalog.CREDITS.min_quantity))}
      </div>`;
}

/* -------------------------------------------------------------------- faq -- */

/**
 * The FAQ as native `<details>` — open-able with no script, and crawlable.
 *
 * Takes the catalog for the same reason the pricing renderers do: the copy
 * quotes the free allowance, and that number has to come from the catalog
 * rather than from a static import this module cannot afford (see
 * `PricingCatalog` above, and `faqEntries` in `content.ts`).
 */
export function renderFaq(catalog: PricingCatalog): string {
  return faqEntries(catalog.PLANS.free.limit)
    .map(
      ({ q, a }) => `<details class="faq__item" name="faq">
          <summary>
            <span>${esc(q)}</span>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>
          </summary>
          <p>${esc(a)}</p>
        </details>`,
    )
    .join('\n        ');
}

/* ------------------------------------------------------------------ steps -- */

export function renderSteps(): string {
  return STEPS.map(
    (step, i) => `<li class="step">
          <span class="step__index" aria-hidden="true">${i + 1}</span>
          <h3 class="step__title">${esc(step.title)}</h3>
          <p>${esc(step.body)}</p>
        </li>`,
  ).join('\n        ');
}

/* --------------------------------------------------------------- transform -- */

/**
 * The two versions of the same job history, as separate lists.
 *
 * They are rendered into panes of an identical row grid (see `site.css`), so the
 * reveal divider cuts a straight line across both rather than a ragged one. The
 * seam does land mid-word — that is inherent to a comparison slider over prose,
 * and it is the interaction the design calls for.
 */
export function renderTransform(): { before: string; after: string } {
  const list = (items: string[]) =>
    items.map((line) => `<li>${esc(line)}</li>`).join('\n                ');
  return {
    before: list(TRANSFORM.before),
    after: list(TRANSFORM.after),
  };
}

/* -------------------------------------------------------- structured data -- */

/**
 * `SoftwareApplication` + `FAQPage` JSON-LD.
 *
 * The offers come from the plan catalog and the questions from the same array
 * the visible FAQ renders, so a rich result can never quote a price or an answer
 * the page no longer gives.
 */
export function renderStructuredData(
  catalog: PricingCatalog,
  appUrl: string,
): string {
  /*
   * Each offer points at its own entry, so a rich result's "buy" link lands
   * where the visible card's does rather than at the app's front door — and a
   * retired plan appears in neither, because `offeredPlans` is what both read.
   *
   * A subscription's `price` is what is actually BILLED on its default term,
   * not the per-month rate. A rich result showing $22.95 for a charge of $68.85
   * is the same deception the visible card is written to avoid, in a place the
   * buyer cannot see the correction.
   */
  const offers = [
    ...catalog.offeredPlans().map(({ id, details }) => {
      const term = catalog.defaultTerm(id);
      const billed = term
        ? catalog.orderedTerms(id).find((t) => t.term === term)?.details
        : undefined;
      return {
        '@type': 'Offer',
        name: details.name,
        price: ((billed?.billed_cents ?? details.price_cents) / 100).toFixed(2),
        priceCurrency: details.currency,
        category: id,
        url: planUrl(appUrl, id, term),
      };
    }),
    {
      '@type': 'Offer',
      name: catalog.CREDITS.name,
      price: (catalog.CREDITS.unit_price_cents / 100).toFixed(2),
      priceCurrency: catalog.CREDITS.currency,
      category: 'credits',
      url: creditsUrl(appUrl, catalog.CREDITS.min_quantity),
    },
  ];

  const graph = [
    {
      '@type': 'SoftwareApplication',
      name: PRODUCT_NAME,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: SITE_URL,
      description: DESCRIPTION,
      offers,
    },
    {
      '@type': 'FAQPage',
      mainEntity: faqEntries(catalog.PLANS.free.limit).map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
  ];

  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
  // `</script>` inside JSON would close the tag early; escaping the slash is the
  // standard defence and leaves the JSON semantically identical.
  return `<script type="application/ld+json">${json.replace(/</g, '\\u003c')}</script>`;
}
