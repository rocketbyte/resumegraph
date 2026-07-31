import { parseCheckoutIntent } from './checkout-intent.js';

describe('parseCheckoutIntent', () => {
  it('selects a purchasable plan', () => {
    expect(parseCheckoutIntent({ plan: 'starter' })).toEqual({
      kind: 'subscription',
      plan: 'starter',
    });
    expect(parseCheckoutIntent({ plan: 'pro' })).toEqual({
      kind: 'subscription',
      plan: 'pro',
    });
  });

  it('selects a one-time pack', () => {
    expect(parseCheckoutIntent({ pack: 'single' })).toEqual({
      kind: 'one_time',
      pack: 'single',
    });
  });

  it('selects nothing for an unknown id', () => {
    // A stale link, or a hand-edited one. Not an error — the picker just opens.
    expect(parseCheckoutIntent({ plan: 'enterprise' })).toBeNull();
    expect(parseCheckoutIntent({ pack: 'ten-pack' })).toBeNull();
  });

  it('selects nothing when both a plan and a pack are named', () => {
    // Honoring one would charge for something the caller did not ask for.
    expect(parseCheckoutIntent({ plan: 'pro', pack: 'single' })).toBeNull();
  });

  it('selects nothing for the free plan', () => {
    // Free is the absence of a subscription; there is no checkout to start.
    expect(parseCheckoutIntent({ plan: 'free' })).toBeNull();
  });

  it('selects nothing when nothing is named', () => {
    expect(parseCheckoutIntent({})).toBeNull();
    expect(parseCheckoutIntent({ plan: null, pack: undefined })).toBeNull();
    expect(parseCheckoutIntent({ plan: '   ' })).toBeNull();
  });

  it('is not case- or whitespace-forgiving about ids it does not know', () => {
    // Trimming is a courtesy for a hand-typed URL; inventing a canonical form
    // for an id the catalog does not define would be guessing.
    expect(parseCheckoutIntent({ plan: ' pro ' })).toEqual({
      kind: 'subscription',
      plan: 'pro',
    });
    expect(parseCheckoutIntent({ plan: 'PRO' })).toBeNull();
  });

  it('carries a catalog id and nothing else', () => {
    /*
     * The whole reason a plan link is safe to share, log, or leave in a browser
     * history: it says which product, never who is buying or for how much.
     */
    const item = parseCheckoutIntent({ plan: 'pro' });
    expect(Object.keys(item ?? {}).sort()).toEqual(['kind', 'plan']);
    const serialized = JSON.stringify(item);
    expect(serialized).not.toMatch(/\d{3,}/); // no amount
    expect(serialized).not.toMatch(/uid|email|owner|token|paypal/i);
  });
});
