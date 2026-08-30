import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { planDetails, type UsageView } from '@cvgs/core';
import { PlanChip } from './PlanChip.js';

function renderChip(usage: Partial<UsageView> | null) {
  render(
    <MemoryRouter>
      <PlanChip usage={usage as UsageView | null} />
    </MemoryRouter>,
  );
}

const base: UsageView = {
  plan: 'free',
  limit: 3,
  used: 1,
  remaining: 2,
  period: '2026-08',
  credits: 0,
  subscription: null,
};

describe('the rail reports the account, not a guess', () => {
  it('says nothing numeric until usage is known', () => {
    renderChip(null);
    expect(screen.queryByRole('meter')).toBeNull();
  });

  it('names the plan the way the rest of the product names it', () => {
    renderChip(base);
    // The catalog's name, not the raw id — `free` must not reach the screen.
    expect(screen.getByText(`${planDetails('free').name} plan`)).toBeTruthy();
  });

  it('carries the whole sentence in the meter for anyone who cannot see it', () => {
    renderChip(base);
    expect(screen.getByRole('meter').getAttribute('aria-label')).toBe(
      '2 of 3 tailoring runs left this period',
    );
  });

  it('measures what has been consumed, not what remains', () => {
    renderChip(base);
    const meter = screen.getByRole('meter');
    expect(meter.getAttribute('aria-valuenow')).toBe('1');
    expect(meter.getAttribute('aria-valuemax')).toBe('3');
  });
});

/*
 * The failure this guards against is specific and expensive: credits are spent
 * only AFTER the monthly allowance runs out, so a reader at zero who has bought
 * resumes is not blocked. The rail is where they look before concluding they
 * are — and telling a paying customer they have nothing left, while they hold
 * something they paid for, is the worst thing this panel can do.
 */
describe('a bought balance is never hidden behind an empty allowance', () => {
  const spent = { ...base, remaining: 0, used: 3 };

  it('reports bought resumes when the allowance is gone', () => {
    renderChip({ ...spent, credits: 4 });
    expect(screen.getByText(/4/)).toBeTruthy();
    expect(document.body.textContent).toMatch(/bought resumes ready to use/i);
  });

  it('says what is spent next rather than implying nothing can be', () => {
    renderChip({ ...spent, credits: 4 });
    expect(document.body.textContent).toMatch(/bought resumes are used next/i);
    // NOT the cycle copy: this reader has already reached the end of it.
    expect(document.body.textContent).not.toMatch(/refresh each month/i);
  });

  it('singularises a balance of one', () => {
    renderChip({ ...spent, credits: 1 });
    expect(document.body.textContent).toMatch(/bought resume ready to use/i);
  });

  it('says when the allowance returns when there is nothing else to spend', () => {
    renderChip({ ...spent, credits: 0 });
    expect(document.body.textContent).toMatch(/return at the start of next/i);
    expect(document.body.textContent).not.toMatch(/ready to use/i);
  });

  it('keeps the cycle copy while the allowance still has runs in it', () => {
    renderChip(base);
    expect(document.body.textContent).toMatch(/refresh each month/i);
  });
});
