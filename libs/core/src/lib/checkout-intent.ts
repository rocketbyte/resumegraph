import type { CheckoutItem } from './ports/payments.js';
import {
  BillingTermSchema,
  defaultTerm,
  isPurchasablePlan,
  isValidCreditQuantity,
  planTerms,
  PlanIdSchema,
} from './plans.js';

/**
 * What a caller may name when it wants a specific catalog entry.
 *
 * Deliberately a plain record of optional strings rather than a URL or a
 * `URLSearchParams`: this is the framework-free layer, and the shape a browser
 * happens to deliver the request in is the caller's problem, not the catalog's.
 */
export interface CheckoutIntentParams {
  plan?: string | null;
  /** Which billing term. Absent means the plan's default, not an error. */
  term?: string | null;
  /** How many credits. Names a number; there are no bundles to pick from. */
  credits?: string | null;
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
 * - a plan that has been RETIRED from sale — the link outlived the offer;
 * - both a plan and a credit quantity — the caller's intent is genuinely
 *   unknown, and picking one would be guessing with someone's money;
 * - a quantity outside the catalog's range, or not a whole number.
 *
 * An out-of-range quantity is REFUSED rather than clamped. Clamping would start
 * a checkout for an amount the buyer never named, which is the one thing a
 * parser handling money must not do.
 *
 * In each case the surface opens with nothing selected, which is a perfectly
 * good state for a plan page and must not be reported as a failure.
 *
 * The returned selection carries a catalog id, a term, or a quantity and nothing
 * else — no amount, no account, no provider reference — so a plan link can be
 * shared, logged, or sit in a browser history without disclosing anything about
 * who followed it. Any price the caller tries to name is ignored: amounts come
 * from the catalog.
 */
export function parseCheckoutIntent(
  params: CheckoutIntentParams,
): CheckoutItem | null {
  const plan = params.plan?.trim();
  const credits = params.credits?.trim();

  // Both named: refuse rather than pick. One of the two would be a charge the
  // caller did not ask for.
  if (plan && credits) return null;

  if (plan) {
    const parsed = PlanIdSchema.safeParse(plan);
    if (!parsed.success) return null;
    if (!isPurchasablePlan(parsed.data)) return null;

    const terms = planTerms(parsed.data);
    if (!terms) return null;

    const asked = params.term?.trim();
    if (asked) {
      const term = BillingTermSchema.safeParse(asked);
      // A term the plan does not offer is a stale link, not a reason to guess.
      if (!term.success || !terms[term.data]) return null;
      return { kind: 'subscription', plan: parsed.data, term: term.data };
    }

    const fallback = defaultTerm(parsed.data);
    if (!fallback) return null;
    return { kind: 'subscription', plan: parsed.data, term: fallback };
  }

  if (credits) {
    // `Number` rather than `parseInt`: `parseInt('12abc')` is 12, and a quantity
    // salvaged from a malformed string is a charge nobody typed.
    const quantity = Number(credits);
    if (!isValidCreditQuantity(quantity)) return null;
    return { kind: 'credits', quantity };
  }

  return null;
}
