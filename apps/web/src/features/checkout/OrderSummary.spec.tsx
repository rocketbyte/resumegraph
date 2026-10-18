import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  CREDITS,
  creditsAmountCents,
  creditUnitPriceCents,
  formatPrice,
  orderedTerms,
} from '@cvgs/core';
import { OrderSummary } from './OrderSummary.js';

/*
 * Read from disk, not imported: several rules below are about what the file
 * SAYS — a `total` prop or a hard-coded amount would satisfy every rendering
 * assertion here while breaking the rule it violates. Vitest's root is the
 * project directory, and jsdom leaves `import.meta.url` a non-file URL.
 */
const source = readFileSync(
  join(process.cwd(), 'src/features/checkout/OrderSummary.tsx'),
  'utf8',
);

describe('a subscription states what is actually charged', () => {
  const quarterly = orderedTerms('pro').find(
    (t) => t.term === 'quarterly',
  )!.details;

  it('shows the rate and the amount billed on the term', () => {
    render(
      <OrderSummary
        item={{ kind: 'subscription', plan: 'pro', term: 'quarterly' }}
      />,
    );

    expect(
      screen.getByText(`${formatPrice(quarterly.per_month_cents)} / month`),
    ).toBeTruthy();
    // The number that reaches the bank, not only the per-month rate.
    expect(
      screen.getAllByText(formatPrice(quarterly.billed_cents)).length,
    ).toBeGreaterThan(0);
  });

  it('does not render the charge smaller than the rate', () => {
    const { container } = render(
      <OrderSummary
        item={{ kind: 'subscription', plan: 'pro', term: 'quarterly' }}
      />,
    );
    const charged = container.querySelector('.order-summary__row--emphasis');
    expect(charged?.textContent).toContain(formatPrice(quarterly.billed_cents));
    // Emphasis is the class that makes it heavier, never lighter.
    expect(charged?.className).toContain('--emphasis');
  });

  it('reports a term the plan does not offer rather than guessing', () => {
    render(
      <OrderSummary
        item={{ kind: 'subscription', plan: 'pro', term: 'weekly' as never }}
      />,
    );
    expect(screen.getByRole('status').textContent).toMatch(/not offered/i);
  });
});

describe('an on-demand purchase shows its arithmetic', () => {
  it('shows quantity, unit price and total', () => {
    render(<OrderSummary item={{ kind: 'credits', quantity: 25 }} />);

    expect(screen.getByLabelText(/how many resumes/i)).toHaveProperty(
      'value',
      '25',
    );
    expect(
      screen.getByText(formatPrice(creditUnitPriceCents(25))),
    ).toBeTruthy();
    expect(screen.getByText(formatPrice(creditsAmountCents(25)))).toBeTruthy();
  });

  it('reprices from the catalog when the quantity changes', () => {
    const onQuantity = vi.fn();
    const { rerender } = render(
      <OrderSummary
        item={{ kind: 'credits', quantity: 25 }}
        onQuantity={onQuantity}
      />,
    );

    fireEvent.change(screen.getByLabelText(/how many resumes/i), {
      target: { value: '40' },
    });
    expect(onQuantity).toHaveBeenCalledWith(40);

    // The caller owns the value; the component reprices whatever it is given.
    rerender(<OrderSummary item={{ kind: 'credits', quantity: 40 }} />);
    expect(screen.getByText(formatPrice(creditsAmountCents(40)))).toBeTruthy();
  });

  it('refuses an out-of-range quantity instead of clamping it', () => {
    const below = CREDITS.min_quantity - 1;
    render(<OrderSummary item={{ kind: 'credits', quantity: below }} />);

    // No total is offered for a quantity that cannot be bought...
    expect(
      screen.queryByText(formatPrice(creditsAmountCents(below))),
    ).toBeNull();
    // ...and nothing silently became the minimum.
    expect(
      screen.queryByText(formatPrice(creditsAmountCents(CREDITS.min_quantity))),
    ).toBeNull();
    expect(screen.getByRole('status').textContent).toMatch(
      new RegExp(String(CREDITS.min_quantity)),
    );
  });

  it('reports purchasability to the surface', () => {
    const onPurchasable = vi.fn();
    render(
      <OrderSummary
        item={{ kind: 'credits', quantity: 25 }}
        onPurchasable={onPurchasable}
      />,
    );

    fireEvent.change(screen.getByLabelText(/how many resumes/i), {
      target: { value: '1' },
    });

    expect(onPurchasable).toHaveBeenCalledWith(false);
  });
});

describe('the action is supplied by the surface', () => {
  it('renders whatever the caller passes and decides nothing itself', () => {
    render(
      <OrderSummary
        item={{ kind: 'credits', quantity: 25 }}
        action={<a href="/plans">Choose a plan</a>}
      />,
    );
    expect(screen.getByRole('link', { name: 'Choose a plan' })).toBeTruthy();
  });

  it('renders no action when none is supplied', () => {
    const { container } = render(
      <OrderSummary item={{ kind: 'credits', quantity: 25 }} />,
    );
    expect(container.querySelector('.order-summary__action')).toBeNull();
    expect(container.querySelector('button')).toBeNull();
  });
});

describe('every figure is derived from the catalog', () => {
  /*
   * Asserted against the source: a `total` or `price` prop would compile and
   * pass every rendering test above while making the component a second place
   * a price can be stated.
   */
  it('accepts no price, total, saving or currency as input', () => {
    const props = source.slice(
      source.indexOf('export interface OrderSummaryProps {'),
      source.indexOf('/**\n * What the buyer is about to pay for'),
    );
    for (const banned of [
      'price',
      'total',
      'saving',
      'amount',
      'currency',
      'cents',
    ]) {
      expect(props.toLowerCase()).not.toMatch(
        new RegExp(`^\\s*${banned}\\??:`, 'm'),
      );
    }
  });

  it('hard-codes no money value', () => {
    /*
     * Comments stripped first: the rule binds the CODE. Prose explaining why a
     * rate must not outshine a charge may quote figures, and a test that
     * forbade that would push the reasoning out of the file to no benefit.
     */
    const code = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(code).not.toMatch(/\$\d/);
    expect(code).not.toMatch(/_cents\s*[:=]\s*\d/);
  });
});

describe('the summary stays presentation', () => {
  it('imports no provider SDK, router, or data client', () => {
    const imports = [...source.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]);
    for (const spec of imports) {
      expect(spec).toMatch(/^(react|@cvgs\/core|\.\/)/);
    }
  });
});

describe('a quantity that costs as much as a larger one', () => {
  it('offers the larger quantity for the same money', () => {
    const onQuantity = vi.fn();
    render(
      <OrderSummary
        item={{ kind: 'credits', quantity: 22 }}
        onQuantity={onQuantity}
      />,
    );
    expect(screen.getByText(/25 resumes cost the same/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Get 25 instead' }));
    expect(onQuantity).toHaveBeenCalledWith(25);
  });
});
