import type { PackDetails, PackId, PlanDetails, PlanId } from '@cvgs/core';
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
  const featured = id === 'pro';
  const items = plan.includes
    .map(
      (item) => `<li>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" /></svg>
              ${esc(item)}
            </li>`,
    )
    .join('\n            ');

  return `<article class="plan${featured ? ' plan--featured' : ''}" data-plan="${esc(id)}">
          ${featured ? '<span class="plan__flag">Most capable</span>' : ''}
          <h3 class="plan__name">${esc(plan.name)}</h3>
          <p class="plan__price">
            <span class="plan__amount">${esc(formatPrice(plan.price_cents, plan.currency))}</span>
            <span class="plan__cadence">per ${esc(plan.cadence)}</span>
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
 * account to attach a purchase to.
 */
export function renderPricing(
  catalog: PricingCatalog,
  ctaHref: string,
): string {
  const cards = Object.entries(catalog.PLANS)
    .map(([id, plan]) => planCard(id, plan, catalog.formatPrice, ctaHref))
    .join('\n        ');
  const packs = Object.entries(catalog.PACKS)
    .map(([id, pack]) => packCard(id, pack, catalog.formatPrice, ctaHref))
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
  const offers = [
    ...Object.entries(catalog.PLANS).map(([id, plan]) => ({
      '@type': 'Offer',
      name: plan.name,
      price: (plan.price_cents / 100).toFixed(2),
      priceCurrency: plan.currency,
      category: id,
      url: appUrl,
    })),
    ...Object.entries(catalog.PACKS).map(([id, pack]) => ({
      '@type': 'Offer',
      name: pack.name,
      price: (pack.price_cents / 100).toFixed(2),
      priceCurrency: pack.currency,
      category: id,
      url: appUrl,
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
