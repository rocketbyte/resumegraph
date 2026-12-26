import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import {
  creditsAmountCents,
  discountedCents,
  formatPrice,
  orderedTerms,
  planDetails,
  planTerms,
  type ReferralInvite,
} from '@resumegraph/core';
import { Checkout } from './Checkout.js';
import { rememberSeenCode } from '../features/referral/inviteCode.js';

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

function renderCheckout(
  path: string,
  invite: Parameters<typeof Checkout>[0]['invite'] = null,
) {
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
        invite={invite}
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
  it('leaves by context rather than to a fixed screen', () => {
    const { onBack } = renderCheckout('/checkout?plan=pro&term=monthly');
    fireEvent.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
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

  it.each(['monthly', 'quarterly', 'annual'])(
    'lists the same limit and unlimited work on the %s term',
    (term) => {
      renderCheckout(`/checkout?plan=pro&term=${term}`);
      const lines = screen
        .getAllByRole('listitem')
        .map((line) => line.textContent);
      expect(lines).toContain('300 matched resumes each month');
      expect(lines).toContain('Unlimited cover letters');
      expect(
        screen.getByText(/no monthly limit.*up to 25 a day, cover letters 40/i),
      ).toBeTruthy();
    },
  );

  it('opens on the credit quantity the address names', () => {
    renderCheckout('/checkout?credits=42');
    expect(screen.getByLabelText(/how many resumes/i)).toHaveProperty(
      'value',
      '42',
    );
  });
});

describe('a referred buyer (#160)', () => {
  // Past day 30: the half tier — 10% off monthly instead of 20%.
  const invite = {
    code: 'K7QM4XRD',
    tier: 'half' as const,
    until: '2099-01-01T00:00:00Z',
    ends: '2099-01-01T00:00:00Z',
    offers: [
      { key: 'pro:monthly', item: 'monthly' as const, percent: 10 },
      { key: 'credits', item: 'credits' as const, percent: 7.5 },
    ],
  };
  const monthly = planTerms('pro')?.monthly ?? { billed_cents: NaN };

  it('is charged the first payment at the tier it is owed, then the full price', () => {
    renderCheckout('/checkout?plan=pro&term=monthly', invite);
    expect(
      screen.getByText(/referral discount, first month \(10%\)/i),
    ).toBeTruthy();
    expect(screen.getByText(/K7QM-4XRD applied/)).toBeTruthy();
    expect(
      screen.getByText(formatPrice(discountedCents(monthly.billed_cents, 10))),
    ).toBeTruthy();
    expect(
      screen.getByText(
        new RegExp(`then \\${formatPrice(monthly.billed_cents)}`, 'i'),
      ),
    ).toBeTruthy();
  });

  it('applies the code from the invite they opened, and the summary takes the discount', async () => {
    rememberSeenCode('K7QM4XRD');
    const onApplyCode = vi.fn();
    function Stateful() {
      const [applied, setApplied] = useState<ReferralInvite | null>(null);
      return (
        <MemoryRouter initialEntries={['/checkout?plan=pro&term=monthly']}>
          <Checkout
            onStartCheckout={vi.fn()}
            onConfirm={vi.fn()}
            invite={applied}
            canApplyCode={applied === null}
            onApplyCode={async (code) => {
              onApplyCode(code);
              setApplied(invite);
            }}
          />
        </MemoryRouter>
      );
    }
    render(<Stateful />);

    expect(screen.queryByText(/referral discount/i)).toBeNull();
    // Filled from the link; nothing is applied until the buyer presses Apply.
    expect(screen.getByLabelText(/referral or coupon code/i)).toHaveProperty(
      'value',
      'K7QM4XRD',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(
      await screen.findByText(/referral discount, first month \(10%\)/i),
    ).toBeTruthy();
    expect(onApplyCode).toHaveBeenCalledExactlyOnceWith('K7QM4XRD');
  });

  it('takes a coupon in the same field: nothing to pay, and no payment asked for', async () => {
    function Stateful() {
      const [free, setFree] = useState(false);
      return (
        <MemoryRouter initialEntries={['/checkout?plan=pro&term=annual']}>
          <Checkout
            onStartCheckout={vi.fn()}
            onConfirm={vi.fn()}
            canApplyCode={!free}
            freeForever={free}
            onApplyCode={async () => setFree(true)}
          />
        </MemoryRouter>
      );
    }
    render(<Stateful />);

    fireEvent.change(screen.getByLabelText(/referral or coupon code/i), {
      target: { value: 'K7QM-4XRD-A2B3' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(
      await screen.findByRole('button', { name: 'Start using Pro' }),
    ).toBeTruthy();
    expect(screen.getByText(formatPrice(0))).toBeTruthy();
    expect(screen.queryByTestId('paypal')).toBeNull();
    expect(screen.queryByTitle('Card number')).toBeNull();
  });

  it('sees no discount on a term the provider cannot discount', () => {
    renderCheckout('/checkout?plan=pro&term=quarterly', invite);
    expect(screen.queryByText(/referral discount/i)).toBeNull();
  });
});

describe('no amount is taken from the client', () => {
  it('ignores a price named in the address', () => {
    renderCheckout('/checkout?credits=25&amount_cents=1&total=0&price=0');
    // Priced from the catalog, not from the link.
    expect(screen.getByText(formatPrice(creditsAmountCents(25)))).toBeTruthy();
  });

  it('charges the quantity on screen after it is changed', () => {
    renderCheckout('/checkout?credits=25');
    fireEvent.change(screen.getByLabelText(/how many resumes/i), {
      target: { value: '40' },
    });
    expect(screen.getByText(formatPrice(creditsAmountCents(40)))).toBeTruthy();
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
