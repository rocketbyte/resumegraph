import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/*
 * The port is where provider-independence is won or lost: it is the one file a
 * provider's vocabulary would leak into first, and a leak there is invisible
 * until someone tries to add a second provider.
 *
 * Asserted against the SOURCE rather than the types, because the thing being
 * protected is what the file says. A `paypal_order_id` field would compile
 * perfectly and pass every behavioral test in the repo.
 */
const source = readFileSync(
  fileURLToPath(new URL('./payments.ts', import.meta.url)),
  'utf8',
);

describe('the payment port names no provider', () => {
  /*
   * Providers the product has used or might plausibly reach for. The point is
   * not the completeness of this list — it is that the file names none of them.
   */
  const providers = [
    'paypal',
    'stripe',
    'braintree',
    'adyen',
    'square',
    'checkout.com',
    'lemonsqueezy',
    'paddle',
  ];

  it.each(providers)('does not mention %s', (provider) => {
    expect(source.toLowerCase()).not.toContain(provider);
  });

  it('imports no SDK', () => {
    const imports = source.match(/from\s+'[^']+'/g) ?? [];
    // The port may only reach sideways into the domain, never outward.
    for (const spec of imports) {
      expect(spec).toMatch(/from\s+'\.{1,2}\//);
    }
  });

  it('names no provider identifier format', () => {
    // `I-ABC` for a subscription, `P-...` for a plan: PayPal's shapes. A port
    // that documents them has made the next adapter's ids wrong by contract.
    expect(source).not.toMatch(/\bI-[A-Z]/);
    expect(source).not.toMatch(/order[_ ]?id\b/i);
  });
});

describe('a started checkout offers both completion routes', () => {
  /*
   * Both fields are required together. The type system already enforces that
   * an adapter returns them; what it cannot enforce is that a future edit does
   * not make one optional, which would break in-page checkout silently.
   */
  it('declares reference and approval_url as required', () => {
    const block = source.slice(
      source.indexOf('export interface Checkout {'),
      source.indexOf('}', source.indexOf('export interface Checkout {')),
    );
    expect(block).toMatch(/\breference:\s*string;/);
    expect(block).toMatch(/\bapproval_url:\s*string;/);
    expect(block).not.toMatch(/\?:/);
  });
});
