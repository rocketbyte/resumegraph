import type { CheckoutItem } from '@resumegraph/core';

/**
 * Where a selection is paid for.
 *
 * The address names WHAT, never how much: there is no parameter here in which a
 * price could be put, so a link that is edited selects a different catalog entry
 * at its own real price rather than the same one cheaper.
 */
export function checkoutPath(item: CheckoutItem): string {
  const params: Record<string, string> =
    item.kind === 'subscription'
      ? { plan: item.plan, term: item.term }
      : { credits: String(item.quantity) };
  return `/checkout?${new URLSearchParams(params).toString()}`;
}
