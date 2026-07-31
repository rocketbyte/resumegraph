import type { CheckoutItem } from './ports/payments.js';
import { isPurchasablePlan, PackIdSchema, PlanIdSchema } from './plans.js';

/**
 * What a caller may name when it wants a specific catalog entry.
 *
 * Deliberately a plain record of optional strings rather than a URL or a
 * `URLSearchParams`: this is the framework-free layer, and the shape a browser
 * happens to deliver the request in is the caller's problem, not the catalog's.
 */
export interface CheckoutIntentParams {
  plan?: string | null;
  pack?: string | null;
}

/**
 * Turns caller-supplied parameters into a validated selection of ONE catalog
 * entry, or into no selection.
 *
 * This lives beside the catalog rather than in the component that reads the URL
 * because it is validation of untrusted input that selects something the product
 * will charge for — and because it is then testable without a DOM. The result is
 * the existing `CheckoutItem`, so nothing new reaches the API: a parsed intent is
 * indistinguishable from a plan the user clicked.
 *
 * Everything ambiguous resolves to `null`, and `null` is NOT an error:
 *
 * - an id that is not in the catalog — a stale link, or a hand-edited one;
 * - both a plan and a pack — the caller's intent is genuinely unknown, and
 *   picking one would be guessing with someone's money;
 * - `free` — not purchasable, so "checkout for free" has no meaning.
 *
 * In each case the surface opens with nothing selected, which is a perfectly
 * good state for a plan picker and must not be reported as a failure.
 *
 * The returned selection carries a catalog id and nothing else — no amount, no
 * account, no provider reference — so a plan link can be shared, logged, or sit
 * in a browser history without disclosing anything about who followed it.
 */
export function parseCheckoutIntent(
  params: CheckoutIntentParams,
): CheckoutItem | null {
  const plan = params.plan?.trim();
  const pack = params.pack?.trim();

  // Both named: refuse rather than pick. One of the two would be a charge the
  // caller did not ask for.
  if (plan && pack) return null;

  if (plan) {
    const parsed = PlanIdSchema.safeParse(plan);
    if (!parsed.success) return null;
    if (!isPurchasablePlan(parsed.data)) return null;
    return { kind: 'subscription', plan: parsed.data };
  }

  if (pack) {
    const parsed = PackIdSchema.safeParse(pack);
    if (!parsed.success) return null;
    return { kind: 'one_time', pack: parsed.data };
  }

  return null;
}
