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
  type PlanId,
  type UsageView,
} from '@cvgs/core';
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

/* Statuses on the cards, leaving out the reader's usage line at the top. */
const cardStatuses = () =>
  screen
    .queryAllByRole('status')
    .filter((el) => !el.classList.contains('upgrade__context'));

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
      expect(screen.getByRole('heading', { name: details.name })).toBeTruthy();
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
      expect(
        screen.queryByRole('heading', { name: PLANS[id].name }),
      ).toBeNull();
    }
  });

  it('tells a holder of a retired plan what they have, as a fact', () => {
    const id = retired[0];
    renderPlans({ usage: { ...usage, plan: id, limit: planLimit(id) } });
    const [note] = cardStatuses();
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

  it('calls only the held term current, and links to managing it', () => {
    renderPlans(
      { ...subscriber(), onSwitchTerm: vi.fn() },
      '/plans?plan=pro&term=quarterly',
    );
    expect(screen.getByText('Current plan')).toBeTruthy();
    expect(screen.getByText(/billed quarterly/i)).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /manage or cancel subscription/i }),
    ).toBeTruthy();
  });

  it('offers another term as a switch, not as the current plan', () => {
    renderPlans({ ...subscriber(), onSwitchTerm: vi.fn() });
    fireEvent.click(screen.getByRole('tab', { name: /monthly/i }));

    expect(screen.queryByText('Current plan')).toBeNull();
    expect(
      screen.getByRole('button', { name: /switch to monthly billing/i }),
    ).toBeTruthy();
    expect(screen.getByText(/nothing is charged today/i)).toBeTruthy();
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

  it('offers no switch on a complimentary plan, on any term', () => {
    renderPlans({
      ...subscriber({ complimentary: true }),
      onSwitchTerm: vi.fn(),
    });
    fireEvent.click(screen.getByRole('tab', { name: /monthly/i }));
    expect(screen.queryByRole('button', { name: /switch to/i })).toBeNull();
    expect(screen.getByText('Current plan')).toBeTruthy();
    expect(screen.getByText(/plan is complimentary until/i)).toBeTruthy();
  });

  it('offers no switch on a cancelled subscription, and says when it ends', () => {
    renderPlans({
      ...subscriber({ status: 'cancelled', cancel_at_period_end: true }),
      onSwitchTerm: vi.fn(),
    });
    fireEvent.click(screen.getByRole('tab', { name: /monthly/i }));
    expect(screen.queryByRole('button', { name: /switch to/i })).toBeNull();
    expect(
      screen.getByText(/canceled\. your .* plan stays active until/i),
    ).toBeTruthy();
  });
  it('shows a scheduled switch on its term, and nothing to buy there', () => {
    renderPlans({
      ...subscriber({ pending_term: { term: 'monthly' } }),
      onSwitchTerm: vi.fn(),
    });
    fireEvent.click(screen.getByRole('tab', { name: /monthly/i }));
    expect(screen.getByText(/^yours from /i)).toBeTruthy();
    expect(screen.getByText(/switching to monthly billing on/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /switch to/i })).toBeNull();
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
      const every = details.months === 1 ? 'month' : `${details.months} months`;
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
      fireEvent.click(screen.getByRole('tab', { name: new RegExp(term, 'i') }));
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
    expect(
      tabs[(selected + 1) % tabs.length].getAttribute('aria-selected'),
    ).toBe('true');
  });

  it('keeps one allowance whatever the term', () => {
    // A longer term is a cheaper way to pay for the same plan, not a bigger one.
    /*
     * Found by the FIGURE it opens with, not by a phrase — the same rule
     * `plans.spec.ts` already documents for the catalog's own guard. Matching
     * on "tailored resume" tied this test to one wording, and it broke the day
     * the advertised operation was renamed to "matched": `find` returned
     * undefined and the failure pointed at the rendered page rather than at the
     * sentence that had moved.
     */
    const allowanceLine = paid.details.includes.find((l) =>
      l.startsWith(`${paid.details.limit} `),
    )!;
    expect(allowanceLine).toBeDefined();
    renderPlans();
    for (const { term } of orderedTerms(paid.id)) {
      fireEvent.click(screen.getByRole('tab', { name: new RegExp(term, 'i') }));
      expect(
        /* `readAs`: the figure is emphasised, so the line spans two elements. */
        screen.getByText(readAs(allowanceLine)),
      ).toBeTruthy();
    }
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

  it('states what a credit grants, when it is spent, and that it never expires', () => {
    renderPlans();
    openOnDemand();
    // The calculator's own note, not the inclusions list beside it.
    const note = screen.getByText(/^Minimum/);
    expect(note.textContent).toMatch(/after your plan allowance/i);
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
    fireEvent.change(screen.getByLabelText('Number of resumes'), {
      target: { value: String(breakEven + 1) },
    });
    const [message] = cardStatuses();
    // Names the volume and the period, so the buyer can check the arithmetic.
    expect(message.textContent).toContain(`${breakEven + 1} resumes a month`);
    expect(message.textContent).toContain(paid.details.name);
  });

  it('does not claim it below the line, where on demand really is cheaper', () => {
    renderPlans();
    fireEvent.change(screen.getByLabelText('Number of resumes'), {
      target: { value: String(breakEven - 1) },
    });
    expect(cardStatuses()).toEqual([]);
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

  it('opens the calculator at the quantity the address names', () => {
    const { navigate } = renderPlans({}, '/plans?credits=42');
    expect(
      (screen.getByLabelText('Number of resumes') as HTMLInputElement).value,
    ).toBe('42');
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

  it('starts no checkout from the plans page at all', () => {
    const { navigate } = renderPlans();
    fireEvent.click(screen.getByRole('button', { name: /^Subscribe to/ }));
    // Everything it can do is navigate; there is no provider URL to follow.
    for (const [path] of navigate.mock.calls as [string][]) {
      expect(path.startsWith('/checkout?')).toBe(true);
    }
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
});

describe('Plans — buying outright is its own card', () => {
  /*
   * It used to be a fourth tab inside the paid plan's card, which put the answer
   * to "I don't want a subscription" inside the subscription — the one place a
   * buyer who does not want one has already stopped reading.
   */
  it('shows it without anything having to be clicked', () => {
    renderPlans();
    expect(screen.getByRole('heading', { name: 'Pay as you go' })).toBeTruthy();
    expect(screen.getByLabelText('Number of resumes')).toBeTruthy();
  });

  /* A way of paying is not a billing period, and must not sit in that row. */
  it('is not a billing period', () => {
    renderPlans();
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent?.trim());
    expect(tabs).not.toContain('Pay as you go');
    expect(tabs.length).toBeGreaterThan(0);
  });

  it('states that it carries no subscription', () => {
    renderPlans();
    expect(screen.getByText('No subscription')).toBeTruthy();
  });

  /*
   * The paid card is on screen beside it now, so the break-even comparison is
   * made as a statement. A button offering to "compare" would point at
   * something already in view.
   */
  it('compares without offering a detour', () => {
    const term = defaultTerm(paid.id)!;
    const breakEven = creditBreakEvenQuantity(paid.id, term)!;
    renderPlans();
    fireEvent.change(screen.getByLabelText('Number of resumes'), {
      target: { value: String(breakEven + 1) },
    });

    expect(cardStatuses()[0].textContent).toContain(paid.details.name);
    expect(screen.queryByRole('button', { name: /^Compare/ })).toBeNull();
  });

  /* Every figure still comes from the catalog, on its own card as before. */
  it('prices from the catalog', () => {
    renderPlans();
    fireEvent.change(screen.getByLabelText('Number of resumes'), {
      target: { value: '30' },
    });
    expect(screen.getByText(formatPrice(creditsAmountCents(30)))).toBeTruthy();
  });
});

describe('Plans — the number is the comparison', () => {
  /*
   * Free and Pro list almost the same sentences; what separates them is `3`
   * against `150`. In uniform muted prose those were the least visible
   * characters on the card.
   */
  it('gives the allowance its own weight', () => {
    renderPlans();
    const figures = document.querySelectorAll('.plan__figure');
    expect(figures.length).toBeGreaterThan(0);
    for (const el of figures) {
      expect(el.textContent).toMatch(/^\d[\d,]*$/);
    }
  });

  /*
   * The emphasis is presentational ONLY. `plans.spec.ts` in libs/core asserts
   * the advertised line equals the enforced cap exactly, so the words a reader
   * gets must still be the catalog's words, character for character.
   */
  it('changes no word of what the catalog promises', () => {
    renderPlans();
    for (const { id } of offeredPlans()) {
      for (const line of PLANS[id].includes) {
        expect(screen.getAllByText(readAs(line)).length).toBeGreaterThan(0);
      }
    }
  });

  /* A line with no leading quantity is left entirely alone. */
  it('emphasises nothing in a line that names no number', () => {
    renderPlans();
    /*
     * Taken FROM the catalog: naming a line here meant the test broke the day
     * the copy was rewritten, for a reason that had nothing to do with what it
     * checks — that a line without a leading number gets no emphasis.
     */
    const line = PLANS[offered[0].id].includes.find((l) => !/^\d/.test(l))!;
    const prose = screen.getAllByText(readAs(line))[0];
    expect(prose.querySelector('.plan__figure')).toBeNull();
  });
});

/**
 * Matches an element by the text it READS AS, ignoring how that text is split
 * across children — which is the whole point once a figure is wrapped in its
 * own element.
 */
function readAs(expected: string) {
  return (_content: string, element: Element | null): boolean => {
    if (!element) return false;
    const own = element.textContent?.replace(/\s+/g, ' ').trim();
    if (own !== expected) return false;
    /* The innermost element that reads this way, not every ancestor too. */
    return !Array.from(element.children).some(
      (child) => child.textContent?.replace(/\s+/g, ' ').trim() === expected,
    );
  };
}
