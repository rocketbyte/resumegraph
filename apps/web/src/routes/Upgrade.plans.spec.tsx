import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import {
  creditsAmountCents,
  defaultTerm,
  discountedCents,
  formatPrice,
  offeredPlans,
  PLANS,
  planTerms,
  type ReferralInvite,
  type UsageView,
} from '@resumegraph/core';
import { Upgrade } from './Upgrade';
import { checkoutPath } from '../features/plans/checkoutPath.js';

const usage: UsageView = {
  plan: 'free',
  limit: PLANS.free.limit,
  used: 0,
  remaining: PLANS.free.limit,
  period: '2026-08',
  credits: 0,
  subscription: null,
};

/*
 * The plan cards, the billing terms and buying outright, as the Upgrade page
 * presents them. `navigate` records where a choice would go — the checkout
 * page, never a provider.
 */
function renderPlans(
  props: Partial<React.ComponentProps<typeof Upgrade>> = {},
  path = '/upgrade',
) {
  const navigate = vi.fn();
  render(
    <MemoryRouter initialEntries={[path]}>
      <Upgrade
        usage={usage}
        onStart={(item) => navigate(checkoutPath(item))}
        onBack={() => undefined}
        {...props}
      />
    </MemoryRouter>,
  );
  return { navigate };
}

const offered = offeredPlans();
/** The one plan sold by term — found in the catalog, not named here. */
const paid = offered.find((e) => planTerms(e.id))!;

describe('Plans — the cards come from the catalog', () => {
  it('shows exactly the plans on sale', () => {
    renderPlans();
    for (const { details } of offered) {
      expect(screen.getByRole('heading', { name: details.name })).toBeTruthy();
    }
  });

  it('marks the current plan and offers no purchase of it', () => {
    renderPlans({ usage: { ...usage, plan: paid.id } });
    expect(screen.getByText('Current plan')).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: `Choose ${paid.details.name}` }),
    ).toBeNull();
  });
});

describe('Plans — a subscriber can change how the plan is paid for', () => {
  /* A quarterly subscriber: the default tab is the term they hold. */
  const subscriber = (
    over: Partial<NonNullable<UsageView['subscription']>> = {},
  ) => ({
    usage: {
      ...usage,
      plan: paid.id,
      subscription: {
        status: 'active' as const,
        term: 'quarterly' as const,
        current_period_end: '2026-12-01T00:00:00Z',
        cancel_at_period_end: false,
        ...over,
      },
    },
  });

  it('switches to the term selected', async () => {
    const onSwitchTerm = vi.fn(async () => undefined);
    renderPlans({ ...subscriber(), onSwitchTerm });
    fireEvent.click(screen.getByRole('tab', { name: /annual/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /switch to annual billing/i }),
    );
    await waitFor(() => expect(onSwitchTerm).toHaveBeenCalledWith('annual'));
  });

  it('says so when the switch could not start, and changes nothing', async () => {
    renderPlans({
      ...subscriber(),
      onSwitchTerm: vi.fn(async () => {
        throw new Error('offline');
      }),
    });
    fireEvent.click(screen.getByRole('tab', { name: /monthly/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /switch to monthly billing/i }),
    );
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /couldn’t change your billing/i,
    );
  });

  it('undoes a scheduled switch by keeping the held term', async () => {
    const onSwitchTerm = vi.fn(async () => undefined);
    renderPlans({
      ...subscriber({ pending_term: { term: 'monthly' } }),
      onSwitchTerm,
    });
    expect(
      screen.getByText(/billed quarterly until .*, then monthly/i),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: /keep quarterly billing/i }),
    );
    await waitFor(() => expect(onSwitchTerm).toHaveBeenCalledWith('quarterly'));
  });

  it('offers no switch while a payment is past due', () => {
    renderPlans({
      ...subscriber({ status: 'past_due' }),
      onSwitchTerm: vi.fn(),
    });
    fireEvent.click(screen.getByRole('tab', { name: /monthly/i }));
    expect(screen.queryByRole('button', { name: /switch to/i })).toBeNull();
    expect(screen.getByText(/last payment didn’t go through/i)).toBeTruthy();
  });
});

describe('Plans — buying resumes outright', () => {
  /*
   * Buying outright used to be a tab inside the paid plan's card. It is its own
   * card now and is on screen from the first paint, so there is nothing to open
   * — this stays as a named no-op so each test still reads as "given the
   * on-demand card".
   */
  function openOnDemand() {
    expect(screen.getByRole('heading', { name: 'Pay as you go' })).toBeTruthy();
  }

  it('computes the total from the catalog on every change', () => {
    renderPlans();
    openOnDemand();
    const field = screen.getByLabelText('Number of resumes');
    fireEvent.change(field, { target: { value: '47' } });
    expect(screen.getByText(formatPrice(creditsAmountCents(47)))).toBeTruthy();
    expect(screen.getByText(/47 credits/)).toBeTruthy();
  });
});

describe('Plans — a referred buyer sees the discount', () => {
  const invite: ReferralInvite = {
    code: 'K7QM4XRD',
    tier: 'full',
    until: '2099-01-01T00:00:00Z',
    ends: '2099-02-01T00:00:00Z',
    // Annual can be charged at a discount; monthly has no referral plan.
    offers: [{ key: `${paid.id}:annual`, item: 'annual', percent: 30 }],
  };

  it('prices the first payment at the discount, and renewals at the catalog price', () => {
    renderPlans({ invite }, `/upgrade?plan=${paid.id}&term=annual`);
    expect(screen.getByText(/code K7QM-4XRD applied/i)).toBeTruthy();
    expect(screen.getByText('30% off your first year')).toBeTruthy();
    const annual = planTerms(paid.id)!.annual!.billed_cents;
    expect(
      screen.getByText(
        `${formatPrice(discountedCents(annual, 30))} for your first 12 months, then ${formatPrice(annual)} every 12 months`,
      ),
    ).toBeTruthy();

    // A term the invite cannot discount is sold at its normal price.
    fireEvent.click(screen.getAllByRole('tab', { name: 'Monthly' })[0]);
    const monthly = planTerms(paid.id)!.monthly!.billed_cents;
    expect(
      screen.getByText(`${formatPrice(monthly)} billed every month`),
    ).toBeTruthy();
    expect(screen.queryByText(/for your first/)).toBeNull();
  });
});

describe('Plans — the address selects and never buys', () => {
  it('opens with the plan and term the address names', () => {
    const { navigate } = renderPlans({}, '/plans?plan=pro&term=annual');
    expect(
      screen.getByRole('tab', { name: 'Annual', selected: true }),
    ).toBeTruthy();
    // Opening an address selects; it never spends and never routes to spending.
    expect(navigate).not.toHaveBeenCalled();
  });

  it.each([
    '/plans?plan=starter',
    '/plans?plan=enterprise',
    '/plans?plan=pro&term=fortnightly',
    '/plans?credits=0',
    '/plans?credits=1e9',
    '/plans?credits=4.5',
  ])('opens with nothing selected for %s, and no error', (path) => {
    const { navigate } = renderPlans({}, path);
    // A stale or hand-edited link is a normal arrival, not a failure.
    expect(screen.queryByRole('alert')).toBeNull();
    // Opening an address selects; it never spends and never routes to spending.
    expect(navigate).not.toHaveBeenCalled();
    expect(
      screen.getByRole('tab', {
        name: new RegExp(defaultTerm(paid.id)!, 'i'),
        selected: true,
      }),
    ).toBeTruthy();
  });
});

describe('Plans — choosing', () => {
  /*
   * Pressing a plan goes to the page where the amount is shown before it is
   * charged. It does NOT start a checkout: a comparison grid is not the screen
   * on which money is decided.
   */
  it('routes to checkout naming the plan and the term', () => {
    const { navigate } = renderPlans();
    const term = defaultTerm(paid.id)!;
    fireEvent.click(
      screen.getByRole('button', {
        name: `Subscribe to ${paid.details.name}, billed ${term}`,
      }),
    );
    expect(navigate).toHaveBeenCalledWith(
      `/checkout?plan=${paid.id}&term=${term}`,
    );
  });

  it('routes with a quantity and never an amount', () => {
    const { navigate } = renderPlans();
    fireEvent.change(screen.getByLabelText('Number of resumes'), {
      target: { value: '25' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Buy 25 resume/ }));

    expect(navigate).toHaveBeenCalledWith('/checkout?credits=25');
    // The catalog prices it. A total in the address is a discount waiting to
    // be typed by hand, so there must be no field it could go in.
    const [path] = navigate.mock.calls[0] as [string];
    const params = new URLSearchParams(path.split('?')[1]);
    for (const named of ['amount', 'amount_cents', 'total', 'price']) {
      expect(params.has(named)).toBe(false);
    }
  });
});
