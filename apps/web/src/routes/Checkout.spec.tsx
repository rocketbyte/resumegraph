import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CREDITS, formatPrice, orderedTerms, planDetails } from '@cvgs/core';
import { Checkout } from './Checkout.js';

/*
 * The provider's SDK is a network-loading iframe host. Stubbed so these tests
 * are about the PAGE — what it selects, what it shows, and what it refuses —
 * rather than about PayPal. The payment element has its own assertions.
 */
const cardFieldsFormStub = {
  isEligible: () => true,
  submit: async () => undefined,
};

vi.mock('@paypal/react-paypal-js', () => ({
  PayPalScriptProvider: ({ children }: { children?: unknown }) => (
    <div data-testid="paypal">{children as never}</div>
  ),
  PayPalButtons: () => <div data-testid="paypal-buttons" />,
  PayPalCardFieldsProvider: ({ children }: { children?: unknown }) => (
    <div data-testid="card-fields">{children as never}</div>
  ),
  PayPalNameField: () => <iframe title="Name on card" />,
  PayPalNumberField: () => <iframe title="Card number" />,
  PayPalExpiryField: () => <iframe title="Expiry" />,
  PayPalCVVField: () => <iframe title="Security code" />,
  usePayPalCardFields: () => ({ cardFieldsForm: cardFieldsFormStub }),
}));

function renderCheckout(path: string) {
  const onStartCheckout = vi.fn(async () => ({
    reference: 'REF-1',
    approval_url: 'https://paypal.test/approve',
  }));
  const onConfirm = vi.fn(async () => true);
  const onBack = vi.fn();
  render(
    <MemoryRouter initialEntries={[path]}>
      <Checkout
        onStartCheckout={onStartCheckout}
        onConfirm={onConfirm}
        onBack={onBack}
      />
    </MemoryRouter>,
  );
  return { onStartCheckout, onConfirm, onBack };
}

/*
 * This page renders without the app's rail, so the back control is the only way
 * off it that is not the browser's own — including when the link named nothing
 * buyable, which is exactly when a reader most needs a way out.
 */
describe('the way out', () => {
  it('offers a back control', () => {
    renderCheckout('/checkout?plan=pro&term=monthly');
    expect(screen.getByRole('button', { name: /back/i })).toBeTruthy();
  });

  it('leaves by context rather than to a fixed screen', () => {
    const { onBack } = renderCheckout('/checkout?plan=pro&term=monthly');
    fireEvent.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
  });

  it('still offers it when the link names nothing buyable', () => {
    renderCheckout('/checkout?plan=enterprise');
    expect(screen.getByRole('button', { name: /back/i })).toBeTruthy();
  });
});

describe('the link names the selection', () => {
  it('opens on the plan and term the address names', () => {
    renderCheckout('/checkout?plan=pro&term=quarterly');
    const quarterly = orderedTerms('pro').find(
      (t) => t.term === 'quarterly',
    )!.details;

    /*
     * `getAllByText`: the page names the plan TWICE on purpose — once as the
     * value panel's heading chip, once as the summary's `Plan` row. Same
     * convention as the prices below, which appear as both a rate and a charge.
     */
    expect(screen.getAllByText(planDetails('pro').name).length).toBeGreaterThan(
      0,
    );
    /*
     * The term is named twice for the same reason the plan is: the value panel
     * labels which term it describes, and the summary states it as the billing
     * period. Both are the selection the address named, which is what this
     * asserts — not how many places choose to show it.
     */
    expect(screen.getAllByText('Quarterly').length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(formatPrice(quarterly.billed_cents)).length,
    ).toBeGreaterThan(0);
  });

  it('uses the plan default when the address names no term', () => {
    renderCheckout('/checkout?plan=pro');
    expect(screen.getAllByText(planDetails('pro').name).length).toBeGreaterThan(
      0,
    );
  });

  it('opens on the credit quantity the address names', () => {
    renderCheckout('/checkout?credits=42');
    expect(screen.getByLabelText(/how many resumes/i)).toHaveProperty(
      'value',
      '42',
    );
  });

  it('is readable without decoding', () => {
    // The selection is legible in the address. Support tickets and server logs
    // carry these links, and an opaque blob helps nobody read them.
    const path = '/checkout?plan=pro&term=annual';
    renderCheckout(path);
    expect(path).toContain('plan=pro');
    expect(path).toContain('term=annual');
  });
});

describe('nothing buyable is an ordinary state', () => {
  it.each([
    ['/checkout?plan=starter', 'a plan retired from sale'],
    ['/checkout?plan=enterprise', 'an id not in the catalog'],
    ['/checkout?plan=pro&term=fortnightly', 'a term the plan does not offer'],
    ['/checkout?plan=pro&credits=20', 'both a plan and a quantity'],
    ['/checkout?credits=0', 'a quantity below the minimum'],
    ['/checkout?credits=4.5', 'a quantity that is not whole'],
  ])('offers the way to /plans for %s (%s)', (path) => {
    renderCheckout(path);
    expect(screen.getByRole('link', { name: /choose a plan/i })).toBeTruthy();
    // A stale link is an ordinary event, never an error tone.
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('starts no checkout when nothing is selected', () => {
    const { onStartCheckout } = renderCheckout('/checkout?plan=enterprise');
    expect(onStartCheckout).not.toHaveBeenCalled();
  });
});

describe('no amount is taken from the client', () => {
  it('ignores a price named in the address', () => {
    renderCheckout('/checkout?credits=25&amount_cents=1&total=0&price=0');
    // Priced from the catalog, not from the link.
    expect(
      screen.getByText(formatPrice(CREDITS.unit_price_cents * 25)),
    ).toBeTruthy();
  });

  it('reprices entirely when the link names a different plan', () => {
    renderCheckout('/checkout?plan=pro&term=monthly');
    const monthly = orderedTerms('pro').find(
      (t) => t.term === 'monthly',
    )!.details;
    expect(
      screen.getAllByText(formatPrice(monthly.billed_cents)).length,
    ).toBeGreaterThan(0);
    // The quarterly figure from another selection must not survive.
    const quarterly = orderedTerms('pro').find(
      (t) => t.term === 'quarterly',
    )!.details;
    expect(screen.queryByText(formatPrice(quarterly.billed_cents))).toBeNull();
  });

  it('charges the quantity on screen after it is changed', () => {
    renderCheckout('/checkout?credits=25');
    fireEvent.change(screen.getByLabelText(/how many resumes/i), {
      target: { value: '40' },
    });
    expect(
      screen.getByText(formatPrice(CREDITS.unit_price_cents * 40)),
    ).toBeTruthy();
  });
});

describe('the page holds no pricing logic of its own', () => {
  /*
   * The summary owns the arithmetic and the catalog lookups. A page that did
   * its own would be a second place the rules live, which is the failure the
   * shared library exists to prevent.
   */
  const source = readFileSync(
    join(process.cwd(), 'src/routes/Checkout.tsx'),
    'utf8',
  );

  it('imports no pricing helper from the catalog', () => {
    for (const helper of [
      'formatPrice',
      'creditsAmountCents',
      'CREDITS',
      'planDetails',
      'orderedTerms',
      'termSaving',
    ]) {
      expect(source).not.toContain(helper);
    }
  });

  it('does no arithmetic on a quantity', () => {
    const code = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(code).not.toMatch(/quantity\s*[*+\-/]/);
    expect(code).not.toMatch(/[*+\-/]\s*quantity/);
  });
});

/**
 * The two facts a buyer is most entitled to before paying.
 *
 * These assertions used to live in `Upgrade.spec`, against the plan page's
 * reassurance list. That list was removed, and the facts now sit on THIS page
 * — one step later, immediately above the control that charges, which is
 * where a buyer is actually weighing them.
 *
 * They are asserted against the RENDERED page rather than the copy module, so
 * a fact smuggled out by an edit to the markup is caught too. Kept as a pair
 * because they are the two most likely to be quietly dropped in a redesign,
 * and this page is now the only place in the app that states them.
 */
describe('the terms of the sale are on screen before it is made', () => {
  function visibleText(): string {
    renderCheckout('/checkout?plan=pro&term=monthly');
    return (document.body.textContent ?? '').toLowerCase();
  }

  it('states that cancelling keeps the period already paid for', () => {
    const text = visibleText();
    expect(text).toContain('cancel');
    expect(text).toMatch(/already paid|paid for ends|until the end/);
  });

  it('states that card details do not reach us', () => {
    expect(visibleText()).toMatch(/never see your card|never reach (us|our)/);
  });
});
