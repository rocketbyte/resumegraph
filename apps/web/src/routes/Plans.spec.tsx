import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import {
  CREDITS,
  creditBreakEvenQuantity,
  creditsAmountCents,
  defaultTerm,
  formatPrice,
  offeredPlans,
  orderedTerms,
  PLANS,
  planLimit,
  planTerms,
  termSaving,
  type CheckoutItem,
  type PlanId,
  type UsageView,
} from '@cvgs/core';
import { Plans } from './Plans';

const usage: UsageView = {
  plan: 'free',
  limit: PLANS.free.limit,
  used: 0,
  remaining: PLANS.free.limit,
  period: '2026-08',
  credits: 0,
  subscription: null,
};

function renderPlans(
  props: Partial<React.ComponentProps<typeof Plans>> = {},
  path = '/plans',
) {
  /* Typed with its parameter, so the recorded calls are inspectable. */
  const onCheckout = vi.fn(
    async (_item: CheckoutItem) => 'https://paypal.test/approve',
  );
  const navigate = vi.fn();
  render(
    <MemoryRouter initialEntries={[path]}>
      <Plans
        usage={usage}
        onCheckout={onCheckout}
        navigate={navigate}
        {...props}
      />
    </MemoryRouter>,
  );
  return { onCheckout, navigate };
}

const offered = offeredPlans();
const retired = (Object.keys(PLANS) as PlanId[]).filter(
  (id) => !offered.some((e) => e.id === id),
);
/** The one plan sold by term — found in the catalog, not named here. */
const paid = offered.find((e) => planTerms(e.id))!;

describe('Plans — the cards come from the catalog', () => {
  it('shows exactly the plans on sale', () => {
    renderPlans();
    for (const { details } of offered) {
      expect(
        screen.getByRole('heading', { name: details.name }),
      ).toBeTruthy();
    }
  });

  /*
   * The grandfathering rule from the page's side. Its other half — that the
   * meter still resolves an allowance for a retired plan — is asserted in
   * `libs/core`, because a test that only reads this page cannot see it.
   */
  it('offers no plan that has been retired from sale', () => {
    expect(retired.length).toBeGreaterThan(0);
    renderPlans();
    for (const id of retired) {
      expect(screen.queryByRole('heading', { name: PLANS[id].name })).toBeNull();
    }
  });

  it('tells a holder of a retired plan what they have, as a fact', () => {
    const id = retired[0];
    renderPlans({ usage: { ...usage, plan: id, limit: planLimit(id) } });
    const note = screen.getByRole('status');
    expect(note.textContent).toContain(PLANS[id].name);
    // Stated, not flagged: nothing here reads as a problem to fix.
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('marks the current plan and offers no purchase of it', () => {
    renderPlans({ usage: { ...usage, plan: paid.id } });
    expect(screen.getByText('Current plan')).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: `Choose ${paid.details.name}` }),
    ).toBeNull();
  });
});

describe('Plans — billing terms', () => {
  it('states the per-month rate and the billed amount for every term', () => {
    renderPlans();
    for (const { term, details } of orderedTerms(paid.id)) {
      fireEvent.click(
        screen.getByRole('tab', {
          name: new RegExp(term.replace('annual', 'Annual'), 'i'),
        }),
      );
      expect(
        screen.getByText(formatPrice(details.per_month_cents)),
      ).toBeTruthy();
      // The number that appears on a statement, in adjacent readable text.
      const every =
        details.months === 1 ? 'month' : `${details.months} months`;
      expect(
        screen.getByText(
          `${formatPrice(details.billed_cents)} billed every ${every}`,
        ),
      ).toBeTruthy();
    }
  });

  it('derives the saving rather than quoting one', () => {
    renderPlans();
    for (const { term } of orderedTerms(paid.id)) {
      const saving = termSaving(paid.id, term);
      if (!saving) continue;
      fireEvent.click(
        screen.getByRole('tab', { name: new RegExp(term, 'i') }),
      );
      // Money AND percent: "$108" is concrete, "30%" is a feeling.
      const badge = screen.getByText(/Save /);
      expect(badge.textContent).toContain(formatPrice(saving.saved_cents));
      expect(badge.textContent).toContain(
        `${saving.saved_percent.toFixed(0)}%`,
      );
    }
  });

  it('pre-selects the catalog default rather than a term typed here', () => {
    renderPlans();
    const term = defaultTerm(paid.id)!;
    expect(
      screen.getByRole('tab', {
        name: new RegExp(term, 'i'),
        selected: true,
      }),
    ).toBeTruthy();
  });

  it('moves between terms with the arrow keys', () => {
    renderPlans();
    const tabs = screen.getAllByRole('tab');
    const selected = tabs.findIndex(
      (t) => t.getAttribute('aria-selected') === 'true',
    );
    fireEvent.keyDown(tabs[selected], { key: 'ArrowRight' });
    expect(tabs[(selected + 1) % tabs.length].getAttribute('aria-selected')).toBe(
      'true',
    );
  });

  it('keeps one allowance whatever the term', () => {
    // A longer term is a cheaper way to pay for the same plan, not a bigger one.
    renderPlans();
    for (const { term } of orderedTerms(paid.id)) {
      fireEvent.click(
        screen.getByRole('tab', { name: new RegExp(term, 'i') }),
      );
      expect(
        screen.getByText(
          `${paid.details.limit} tailored resumes per month`,
        ),
      ).toBeTruthy();
    }
  });
});

describe('Plans — buying resumes outright', () => {
  function openOnDemand() {
    fireEvent.click(screen.getByRole('tab', { name: 'On demand' }));
  }

  it('computes the total from the catalog on every change', () => {
    renderPlans();
    openOnDemand();
    const field = screen.getByLabelText('Number of resumes');
    fireEvent.change(field, { target: { value: '47' } });
    expect(
      screen.getByText(formatPrice(creditsAmountCents(47))),
    ).toBeTruthy();
    expect(screen.getByText(/47 credits/)).toBeTruthy();
  });

  it('states what a credit grants, when it is spent, and that it never expires', () => {
    renderPlans();
    openOnDemand();
    // The calculator's own note, not the inclusions list beside it.
    const note = screen.getByText(/^Minimum/);
    expect(note.textContent).toMatch(/after your monthly allowance/i);
    expect(note.textContent).toMatch(/never expire/i);
  });

  it('states the minimum where the buyer meets it', () => {
    renderPlans();
    openOnDemand();
    expect(
      screen.getByText(new RegExp(`Minimum ${CREDITS.min_quantity} resumes`)),
    ).toBeTruthy();
  });

  it('carries the total in the slider’s accessible value', () => {
    // A slider position is not a price; a screen reader must hear the price.
    renderPlans();
    openOnDemand();
    const slider = screen.getByRole('slider');
    expect(slider.getAttribute('aria-valuetext')).toContain(
      formatPrice(creditsAmountCents(CREDITS.min_quantity)),
    );
  });
});

describe('Plans — the break-even message', () => {
  const term = defaultTerm(paid.id)!;
  const breakEven = creditBreakEvenQuantity(paid.id, term)!;

  it('says the subscription costs less above the line', () => {
    renderPlans();
    fireEvent.click(screen.getByRole('tab', { name: 'On demand' }));
    fireEvent.change(screen.getByLabelText('Number of resumes'), {
      target: { value: String(breakEven + 1) },
    });
    const message = screen.getByRole('status');
    // Names the volume and the period, so the buyer can check the arithmetic.
    expect(message.textContent).toContain(`${breakEven + 1} resumes a month`);
    expect(message.textContent).toContain(paid.details.name);
  });

  it('does not claim it below the line, where on demand really is cheaper', () => {
    renderPlans();
    fireEvent.click(screen.getByRole('tab', { name: 'On demand' }));
    fireEvent.change(screen.getByLabelText('Number of resumes'), {
      target: { value: String(breakEven - 1) },
    });
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('Plans — the address selects and never buys', () => {
  it('opens with the plan and term the address names', () => {
    const { onCheckout } = renderPlans({}, '/plans?plan=pro&term=annual');
    expect(
      screen.getByRole('tab', { name: 'Annual', selected: true }),
    ).toBeTruthy();
    expect(onCheckout).not.toHaveBeenCalled();
  });

  it('opens the calculator at the quantity the address names', () => {
    const { onCheckout } = renderPlans({}, '/plans?credits=42');
    expect(
      (screen.getByLabelText('Number of resumes') as HTMLInputElement).value,
    ).toBe('42');
    expect(onCheckout).not.toHaveBeenCalled();
  });

  it.each([
    '/plans?plan=starter',
    '/plans?plan=enterprise',
    '/plans?plan=pro&term=fortnightly',
    '/plans?credits=0',
    '/plans?credits=1e9',
    '/plans?credits=4.5',
  ])('opens with nothing selected for %s, and no error', (path) => {
    const { onCheckout } = renderPlans({}, path);
    // A stale or hand-edited link is a normal arrival, not a failure.
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onCheckout).not.toHaveBeenCalled();
    expect(
      screen.getByRole('tab', {
        name: new RegExp(defaultTerm(paid.id)!, 'i'),
        selected: true,
      }),
    ).toBeTruthy();
  });
});

describe('Plans — purchase', () => {
  it('names what is bought and for how it is billed', async () => {
    const { onCheckout, navigate } = renderPlans();
    const term = defaultTerm(paid.id)!;
    fireEvent.click(
      screen.getByRole('button', {
        name: `Subscribe to ${paid.details.name}, billed ${term}`,
      }),
    );
    await waitFor(() =>
      expect(onCheckout).toHaveBeenCalledWith({
        kind: 'subscription',
        plan: paid.id,
        term,
      }),
    );
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith('https://paypal.test/approve'),
    );
  });

  it('sends a quantity and never an amount', async () => {
    const { onCheckout } = renderPlans();
    fireEvent.click(screen.getByRole('tab', { name: 'On demand' }));
    fireEvent.change(screen.getByLabelText('Number of resumes'), {
      target: { value: '25' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Buy 25 resume/ }));
    await waitFor(() =>
      expect(onCheckout).toHaveBeenCalledWith({
        kind: 'credits',
        quantity: 25,
      }),
    );
    // The server prices it. A total in the request is a discount waiting to be
    // typed by hand.
    expect(onCheckout.mock.calls[0][0]).not.toHaveProperty('amount_cents');
  });

  it('starts one checkout however many times the button is pressed', async () => {
    const onCheckout = vi.fn(
      () => new Promise<string>(() => undefined), // never resolves
    );
    renderPlans({ onCheckout });
    const button = screen.getByRole('button', { name: /^Subscribe to/ });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(onCheckout).toHaveBeenCalledTimes(1));
  });

  it('keeps the selection and says nothing was charged when it fails', async () => {
    const onCheckout = vi.fn(async () => {
      throw new Error('provider down');
    });
    renderPlans({ onCheckout });
    fireEvent.click(screen.getByRole('button', { name: /^Subscribe to/ }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/nothing was charged/i);
    // The choice survives the failure, so retrying is one press.
    expect(
      screen.getByRole('tab', {
        name: new RegExp(defaultTerm(paid.id)!, 'i'),
        selected: true,
      }),
    ).toBeTruthy();
  });
});

describe('Plans — when the account is unknown', () => {
  it('renders the catalog while entitlements are loading', () => {
    // Prices do not depend on who is asking.
    renderPlans({ usage: null });
    for (const { details } of offered) {
      expect(screen.getByRole('heading', { name: details.name })).toBeTruthy();
    }
    expect(screen.queryByText('Current plan')).toBeNull();
  });

  it('renders the catalog and offers a retry when the lookup failed', () => {
    const onRetryUsage = vi.fn();
    renderPlans({ usage: null, usageError: true, onRetryUsage });
    expect(
      screen.getByRole('heading', { name: paid.details.name }),
    ).toBeTruthy();
    expect(screen.queryByText('Current plan')).toBeNull();

    fireEvent.click(
      screen.getByRole('button', { name: 'Retry loading your plan' }),
    );
    expect(onRetryUsage).toHaveBeenCalled();
  });
});
