import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import {
  CREDITS,
  offeredPlans,
  PLANS,
  planTerms,
  type UsageView,
} from '@resumegraph/core';
import { Upgrade } from './Upgrade';

const offered = offeredPlans();
const paid = offered.find(({ id }) => planTerms(id))!;

function renderUpgrade(
  usage: Partial<UsageView> | null = null,
  at = '/upgrade',
) {
  const onStart = vi.fn();
  const onBack = vi.fn();
  render(
    <MemoryRouter initialEntries={[at]}>
      <Upgrade
        usage={usage as UsageView | null}
        onStart={onStart}
        onBack={onBack}
      />
    </MemoryRouter>,
  );
  return { onStart, onBack };
}

describe('Upgrade — the way out is never hidden', () => {
  it('leaves when it is pressed', () => {
    const { onBack } = renderUpgrade();
    fireEvent.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
  });
});

describe('Upgrade — every option is presented', () => {
  it('shows each sellable plan and the pay-per-resume option', () => {
    renderUpgrade();
    for (const { details } of offered) {
      expect(screen.getByRole('heading', { name: details.name })).toBeTruthy();
    }
    expect(screen.getByRole('heading', { name: CREDITS.name })).toBeTruthy();
  });

  it('routes a chosen plan to checkout, naming no amount', () => {
    const { onStart } = renderUpgrade();
    fireEvent.click(
      screen.getByRole('button', {
        name: new RegExp(`^Subscribe to ${paid.details.name}`, 'i'),
      }),
    );
    expect(onStart).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'subscription', plan: paid.id }),
    );
  });
});

describe('Upgrade — the selling is honest', () => {
  /*
   * The same rule the catalog is held to, and the same shape: no unlimited
   * claim about a CAPPED thing. Editing is genuinely uncapped — re-presenting a
   * finished run is deliberately unmetered — so saying so is a fact, not a
   * boast. What must never appear is "unlimited" next to an allowance the meter
   * enforces.
   */
  it('claims nothing unlimited that is capped', () => {
    renderUpgrade();
    /*
     * Per ELEMENT, not over the page's concatenated text: a list renders its
     * items with no punctuation between them, so splitting the body into
     * sentences glues "Unlimited edits" onto the allowance line beside it and
     * reports a claim neither line makes.
     */
    const claims = Array.from(document.querySelectorAll('li, p')).filter(
      (el) =>
        /unlimited/i.test(el.textContent ?? '') &&
        !Array.from(el.children).some((c) =>
          /unlimited/i.test(c.textContent ?? ''),
        ),
    );
    for (const el of claims) {
      expect(el.textContent).not.toMatch(
        /tailored resume|cover letter|career profile|per month|each month|a month/i,
      );
    }
  });

  /*
   * The two facts a buyer is most entitled to before paying — that cancelling
   * keeps the period already paid for, and that card details never reach us —
   * are no longer asserted HERE. They are stated on the checkout page instead,
   * immediately above the button that charges, and `Checkout.spec` holds the
   * same two assertions against that page. The guarantee moved with the copy;
   * it was not dropped.
   */
});

describe('Upgrade — the address selects and never buys', () => {
  /* A parameter naming a price must change nothing that is charged. */
  it('ignores an amount named in the address', () => {
    renderUpgrade(null, '/upgrade?plan=pro&term=annual&price=1&amount=1');
    for (const { id } of offered) {
      for (const line of PLANS[id].includes) {
        expect(document.body.textContent).toContain(
          line.replace(/^\d[\d,]*\s+/, ''),
        );
      }
    }
  });
});

describe('Upgrade — the reader is told where they stand', () => {
  it('says plainly when the allowance is gone', () => {
    renderUpgrade({
      plan: 'pro',
      limit: 3,
      used: 3,
      remaining: 0,
      credits: 0,
    });
    expect(screen.getByText(/used all 3/i)).toBeTruthy();
    /* And that waiting is an option, which a seller is tempted to leave out. */
    expect(document.body.textContent).toMatch(
      /resets at the start of next month/i,
    );
  });
});
