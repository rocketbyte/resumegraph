import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import {
  CREDITS,
  hasFalseUnlimitedClaim,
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
   * The same rule the catalog is held to: a card may call something unlimited
   * only while that plan sets no limit on it.
   */
  it('claims nothing unlimited that the plan limits', () => {
    renderUpgrade();
    for (const { id, details } of offered) {
      const card = screen
        .getByRole('heading', { name: details.name })
        .closest('article') as HTMLElement;
      for (const line of within(card).getAllByRole('listitem')) {
        expect(hasFalseUnlimitedClaim(id, line.textContent ?? '')).toBe(false);
      }
    }
  });

  it('states the one limit on Pro, what is unlimited, and the daily limits', () => {
    renderUpgrade();
    const card = screen
      .getByRole('heading', { name: PLANS.pro.name })
      .closest('article') as HTMLElement;
    const lines = within(card)
      .getAllByRole('listitem')
      .map((line) => line.textContent);
    expect(lines).toEqual(
      expect.arrayContaining([
        `${PLANS.pro.limit} matched resumes each month`,
        'Unlimited cover letters',
        'Unlimited resume translations',
        'Unlimited additions to your career profile',
        'Unlimited skills assessments',
      ]),
    );
    expect(
      within(card).getByText(
        /up to 25 a day, cover letters 40 and assessments 10/i,
      ),
    ).toBeTruthy();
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
      period: '2026-12',
      credits: 0,
    });
    expect(screen.getByText(/used all 3/i)).toBeTruthy();
    /* And that waiting is an option, which a seller is tempted to leave out. */
    expect(document.body.textContent).toMatch(/resets on January 1/i);
  });
});
