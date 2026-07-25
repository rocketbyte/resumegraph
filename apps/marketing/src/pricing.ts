import { formatPrice, PLANS, type PlanDetails, type PlanId } from '@cvgs/core';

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

function planCard(id: PlanId, plan: PlanDetails, ctaHref: string): string {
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
export function renderPricing(ctaHref: string): string {
  const cards = (Object.keys(PLANS) as PlanId[])
    .map((id) => planCard(id, PLANS[id], ctaHref))
    .join('\n      ');
  return `<div class="plans">
      ${cards}
    </div>`;
}
