import { parseCheckoutIntent } from './checkout-intent.js';
import { CREDITS } from './plans.js';

describe('parseCheckoutIntent', () => {
  it('selects a sellable plan on its default term', () => {
    expect(parseCheckoutIntent({ plan: 'pro' })).toEqual({
      kind: 'subscription',
      plan: 'pro',
      term: 'quarterly',
    });
  });

  it('selects a named term', () => {
    for (const term of ['monthly', 'quarterly', 'annual'] as const) {
      expect(parseCheckoutIntent({ plan: 'pro', term })).toEqual({
        kind: 'subscription',
        plan: 'pro',
        term,
      });
    }
  });

  it('selects nothing for a term the plan does not offer', () => {
    // A stale link, not a reason to fall back to some other term and charge for it.
    expect(parseCheckoutIntent({ plan: 'pro', term: 'weekly' })).toBeNull();
  });

  it('selects nothing for a plan retired from sale', () => {
    /*
     * Starter is still enforced for the accounts holding it, and still absent
     * from anything that could sell it. A link that outlived the offer opens the
     * page with nothing selected.
     */
    expect(parseCheckoutIntent({ plan: 'starter' })).toBeNull();
  });

  it('selects a credit quantity', () => {
    expect(parseCheckoutIntent({ credits: '50' })).toEqual({
      kind: 'credits',
      quantity: 50,
    });
  });

  it('refuses a quantity outside the catalog range rather than clamping', () => {
    /*
     * Clamping would start a checkout for an amount the buyer never named. The
     * page opens with nothing selected instead.
     */
    expect(
      parseCheckoutIntent({ credits: String(CREDITS.min_quantity - 1) }),
    ).toBeNull();
    expect(
      parseCheckoutIntent({ credits: String(CREDITS.max_quantity + 1) }),
    ).toBeNull();
  });

  it('refuses a quantity that is not a whole number', () => {
    expect(parseCheckoutIntent({ credits: '12.5' })).toBeNull();
    expect(parseCheckoutIntent({ credits: '12abc' })).toBeNull();
    expect(parseCheckoutIntent({ credits: 'lots' })).toBeNull();
  });

  it('selects nothing for an unknown id', () => {
    // A stale link, or a hand-edited one. Not an error — the page just opens.
    expect(parseCheckoutIntent({ plan: 'enterprise' })).toBeNull();
  });

  it('selects nothing when both a plan and credits are named', () => {
    // Honoring one would charge for something the caller did not ask for.
    expect(parseCheckoutIntent({ plan: 'pro', credits: '50' })).toBeNull();
  });

  it('selects nothing for the free plan', () => {
    // Free is the absence of a subscription; there is no checkout to start.
    expect(parseCheckoutIntent({ plan: 'free' })).toBeNull();
  });

  it('selects nothing when nothing is named', () => {
    expect(parseCheckoutIntent({})).toBeNull();
    expect(parseCheckoutIntent({ plan: null, credits: undefined })).toBeNull();
    expect(parseCheckoutIntent({ plan: '   ' })).toBeNull();
  });

  it('is not case- or whitespace-forgiving about ids it does not know', () => {
    // Trimming is a courtesy for a hand-typed URL; inventing a canonical form
    // for an id the catalog does not define would be guessing.
    expect(parseCheckoutIntent({ plan: ' pro ' })).toEqual({
      kind: 'subscription',
      plan: 'pro',
      term: 'quarterly',
    });
    expect(parseCheckoutIntent({ plan: 'PRO' })).toBeNull();
  });

  it('never honors an amount the caller supplies', () => {
    // Amounts come from the catalog. A price in a link is not an offer.
    const item = parseCheckoutIntent({
      plan: 'pro',
      ...({ amount: '1', price_cents: '1' } as object),
    });
    expect(item).toEqual({
      kind: 'subscription',
      plan: 'pro',
      term: 'quarterly',
    });
  });

  it('carries a catalog id and nothing else', () => {
    /*
     * The whole reason a plan link is safe to share, log, or leave in a browser
     * history: it says which product, never who is buying or for how much.
     */
    const item = parseCheckoutIntent({ plan: 'pro' });
    expect(Object.keys(item ?? {}).sort()).toEqual(['kind', 'plan', 'term']);
    const serialized = JSON.stringify(item);
    expect(serialized).not.toMatch(/\d{3,}/); // no amount
    expect(serialized).not.toMatch(/uid|email|owner|token|paypal/i);
  });
});
