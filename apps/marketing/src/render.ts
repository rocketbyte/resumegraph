import type { PackDetails, PackId, PlanDetails, PlanId } from '@cvgs/core';
import { entryUrl } from './app-url.js';
import {
  DESCRIPTION,
  FAQ,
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
  PACKS: Record<PackId, PackDetails>;
  formatPrice: (cents: number, currency?: string) => string;
  /**
   * Cheapest first, and which plan to emphasize — both decided by the catalog
   * (#26). This page used to iterate declaration order and hardcode `pro` as the
   * featured card, so a pricing change could reorder the grid without anyone
   * touching it, and the in-app picker could emphasize a different plan than the
   * page that sold it.
   */
  orderedPlans: () => { id: PlanId; details: PlanDetails }[];
  orderedPacks: () => { id: PackId; details: PackDetails }[];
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

function planCard(
  id: string,
  plan: PlanDetails,
  formatPrice: PricingCatalog['formatPrice'],
  ctaHref: string,
): string {
  const featured = plan.featured;
  const items = plan.includes
    .map(
      (item) => `<li>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" /></svg>
              ${esc(item)}
            </li>`,
    )
    .join('\n            ');

  return `<article class="plan${featured ? ' plan--featured' : ''}" data-plan="${esc(id)}">
          ${featured ? '<span class="plan__flag">Most popular</span>' : ''}
          <div class="plan__head">
            <h3 class="plan__name">${esc(plan.name)}</h3>
            <p class="plan__tagline">${esc(plan.tagline)}</p>
          </div>
          <p class="plan__price">
            <span class="plan__amount">${esc(formatPrice(plan.price_cents, plan.currency))}</span>
            <span class="plan__cadence">/ ${esc(plan.cadence)}</span>
          </p>
          <ul class="plan__includes">
            ${items}
          </ul>
          <a class="btn ${featured ? 'btn--primary' : 'btn--secondary'} btn--block" href="${esc(ctaHref)}"
            >Start on ${esc(plan.name)}</a
          >
        </article>`;
}

/**
 * A one-time pack, rendered beside the subscriptions but visually distinct.
 *
 * Recurring and single charges are the two things a pricing page must never let
 * a visitor confuse, so the cadence line says "one-time payment" in the same slot
 * where a plan says "per month", and the card carries its own modifier class.
 */
function packCard(
  id: string,
  pack: PackDetails,
  formatPrice: PricingCatalog['formatPrice'],
  ctaHref: string,
): string {
  const items = pack.includes
    .map(
      (item) => `<li>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" /></svg>
              ${esc(item)}
            </li>`,
    )
    .join('\n            ');

  return `<article class="plan plan--oneoff" data-pack="${esc(id)}">
          <span class="plan__flag plan__flag--oneoff">No subscription</span>
          <h3 class="plan__name">${esc(pack.name)}</h3>
          <p class="plan__price">
            <span class="plan__amount">${esc(formatPrice(pack.price_cents, pack.currency))}</span>
            <span class="plan__cadence">one-time payment</span>
          </p>
          <ul class="plan__includes">
            ${items}
          </ul>
          <a class="btn btn--secondary btn--block" href="${esc(ctaHref)}"
            >Buy ${esc(pack.name.toLowerCase())}</a
          >
        </article>`;
}

/**
 * The pricing grid. Generated so the page can never advertise a price or an
 * allowance the product does not honor — the same discipline the in-app plan
 * card follows.
 *
 * The call to action leads INTO the app rather than starting a checkout: this
 * page holds no session, so it does not know who the visitor is and has no
 * account to attach a purchase to. What it CAN do — and now does (#26) — is name
 * the entry the visitor chose, so the app picks the decision up instead of
 * asking again.
 *
 * Order and emphasis both come from the catalog, so this renderer no longer has
 * an opinion about which plan matters.
 */
export function renderPricing(catalog: PricingCatalog, appUrl: string): string {
  const cards = catalog
    .orderedPlans()
    .map(({ id, details }) =>
      planCard(id, details, catalog.formatPrice, entryUrl(appUrl, 'plan', id)),
    )
    .join('\n        ');
  const packs = catalog
    .orderedPacks()
    .map(({ id, details }) =>
      packCard(id, details, catalog.formatPrice, entryUrl(appUrl, 'pack', id)),
    )
    .join('\n        ');
  return `<div class="plans">
        ${cards}
        ${packs}
      </div>`;
}

/* -------------------------------------------------------------------- faq -- */

/** The FAQ as native `<details>` — open-able with no script, and crawlable. */
export function renderFaq(): string {
  return FAQ.map(
    ({ q, a }) => `<details class="faq__item" name="faq">
          <summary>
            <span>${esc(q)}</span>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>
          </summary>
          <p>${esc(a)}</p>
        </details>`,
  ).join('\n        ');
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
  // Each offer points at its own entry, so a rich result's "buy" link lands
  // where the visible card's does rather than at the app's front door.
  const offers = [
    ...catalog.orderedPlans().map(({ id, details }) => ({
      '@type': 'Offer',
      name: details.name,
      price: (details.price_cents / 100).toFixed(2),
      priceCurrency: details.currency,
      category: id,
      url: entryUrl(appUrl, 'plan', id),
    })),
    ...catalog.orderedPacks().map(({ id, details }) => ({
      '@type': 'Offer',
      name: details.name,
      price: (details.price_cents / 100).toFixed(2),
      priceCurrency: details.currency,
      category: id,
      url: entryUrl(appUrl, 'pack', id),
    })),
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
      mainEntity: FAQ.map(({ q, a }) => ({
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
