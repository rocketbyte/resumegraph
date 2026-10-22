import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { type UsageView } from '@resumegraph/core';
import { PlanChip } from './PlanChip.js';

/** Render the line, and open its details the way a reader would. */
function renderChip(usage: Partial<UsageView> | null, open = true) {
  render(
    <MemoryRouter>
      <PlanChip usage={usage as UsageView | null} />
    </MemoryRouter>,
  );
  const summary = screen.queryByRole('button', { name: /plan:/i });
  if (open && summary) fireEvent.click(summary);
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
    const details = screen.getByRole('dialog', { name: 'Your plan' });
    expect(details.textContent).toMatch(/4\s*bought resumes ready to use/i);
  });

  it('points a spent Free account at buying', () => {
    renderChip({ ...spent, credits: 0 });
    expect(document.body.textContent).toMatch(/choose a plan to make more/i);
    expect(document.body.textContent).not.toMatch(/next month/i);
  });
});
