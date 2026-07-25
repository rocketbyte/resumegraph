import type { PlanDetails, PlanId } from '@cvgs/core';

/**
 * What `renderPricing` needs from `@cvgs/core`, passed in rather than imported.
 *
 * The renderer is called from `vite.config.mts`, and Nx loads that config while
 * computing the **project graph** — before any project is built. A static import
 * of `@cvgs/core` there resolves to the package's `dist` entry, which does not
 * exist on a clean checkout, so the graph fails to process and every target in
 * the workspace dies with it. Taking the catalog as an argument keeps the
 * package out of the config's load-time module graph; the config imports it
 * dynamically at build time, when `dist` has been built.
 *
 * The type-only import above is erased at compile time, so it costs no
 * resolution.
 */
export interface PricingCatalog {
  PLANS: Record<PlanId, PlanDetails>;
  formatPrice: (cents: number, currency?: string) => string;
}

/**
 * Escapes text destined for HTML. The plan catalog is repo-authored data, but it
 * is being rendered into markup — trusting provenance a future contributor may
 * not preserve is how an injection gets in.
 */
function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function planCard(
  id: string,
  plan: PlanDetails,
  formatPrice: PricingCatalog['formatPrice'],
  ctaHref: string,
): string {
  const items = plan.includes
    .map((item) => `<li><span aria-hidden="true">✓</span> ${esc(item)}</li>`)
    .join('\n          ');
  return `<article class="plan" data-plan="${esc(id)}">
        <h3 class="plan__name">${esc(plan.name)}</h3>
        <p class="plan__price">
          <strong>${esc(formatPrice(plan.price_cents, plan.currency))}</strong>
          <span class="plan__cadence">/ ${esc(plan.cadence)}</span>
        </p>
        <ul class="plan__includes">
          ${items}
        </ul>
        <a class="btn btn--${id === 'pro' ? 'primary' : 'secondary'}" href="${esc(ctaHref)}"
          >Start with ${esc(plan.name)}</a
        >
      </article>`;
}

/**
 * The pricing section, rendered from the plan catalog at **build time** (see
 * `vite.config.mts`). Generated rather than written so the page can never
 * advertise a price or an allowance the product does not honor — the same
 * discipline the in-app plan card follows.
 */
export function renderPricing(
  catalog: PricingCatalog,
  ctaHref: string,
): string {
  const cards = Object.entries(catalog.PLANS)
    .map(([id, plan]) => planCard(id, plan, catalog.formatPrice, ctaHref))
    .join('\n      ');
  return `<div class="plans">
      ${cards}
    </div>`;
}
