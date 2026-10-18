import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import {
  creditsAmountCents,
  formatPrice,
  PLANS,
  type PurchaseView,
  type UsageView,
  type UserProfile,
} from '@cvgs/core';
import { Preferences } from './Preferences';
import { getLocale } from '../paraglide/runtime.js';

const profile: UserProfile = {
  uid: 'u1',
  email: 'ada.lovelace@example.com',
  first_name: 'Ada',
  last_name: 'Lovelace',
  created_at: '2026-01-01T00:00:00.000Z',
};

const usage: UsageView = {
  plan: 'free',
  limit: 3,
  used: 1,
  remaining: 2,
  period: '2026-07',
  credits: 0,
  subscription: null,
};

function renderPrefs(
  opts: {
    profile?: UserProfile | null;
    usage?: UsageView | null;
    onSaveProfile?: (input: {
      first_name?: string;
      last_name?: string;
      locale?: 'en' | 'es';
    }) => Promise<UserProfile>;
    onCancelSubscription?: () => Promise<void>;
    purchases?: PurchaseView[];
  } = {},
) {
  const onSaveProfile =
    opts.onSaveProfile ??
    vi.fn(
      async (input: {
        first_name?: string;
        last_name?: string;
        locale?: 'en' | 'es';
      }) => ({
        ...profile,
        ...input,
      }),
    );
  render(
    // The billing card links to /plans, so the screen needs a router.
    <MemoryRouter>
      <Preferences
        profile={opts.profile === undefined ? profile : opts.profile}
        usage={opts.usage === undefined ? usage : opts.usage}
        onSaveProfile={onSaveProfile}
        onCancelSubscription={opts.onCancelSubscription}
        purchases={opts.purchases}
        signOut={vi.fn(async () => undefined)}
      />
    </MemoryRouter>,
  );
  return { onSaveProfile };
}

const saveButton = () =>
  screen.getByRole('button', { name: 'Save changes' }) as HTMLButtonElement;

describe('Account settings — profile', () => {
  it('shows the stored names and email', () => {
    renderPrefs();
    expect(
      (screen.getByLabelText('First name') as HTMLInputElement).value,
    ).toBe('Ada');
    expect((screen.getByLabelText('Last name') as HTMLInputElement).value).toBe(
      'Lovelace',
    );
    expect(
      (screen.getByLabelText(/Email address/) as HTMLInputElement).value,
    ).toBe('ada.lovelace@example.com');
  });

  it('does not let the email be edited here', () => {
    renderPrefs();
    const email = screen.getByLabelText(/Email address/) as HTMLInputElement;
    expect(email.disabled).toBe(true);
    expect(screen.getByText(/sign-in identity/i)).toBeTruthy();
  });

  it('keeps Save inert until something actually changes', () => {
    renderPrefs();
    expect(saveButton().disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('First name'), {
      target: { value: 'Grace' },
    });
    expect(saveButton().disabled).toBe(false);
  });

  it('saves the edited names and reports success', async () => {
    const { onSaveProfile } = renderPrefs();
    fireEvent.change(screen.getByLabelText('First name'), {
      target: { value: 'Grace' },
    });
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(onSaveProfile).toHaveBeenCalledWith({
        first_name: 'Grace',
        last_name: 'Lovelace',
      }),
    );
    expect(await screen.findByRole('status')).toBeTruthy();
  });

  it('keeps the typed values when the save fails', async () => {
    renderPrefs({
      onSaveProfile: async () => {
        throw new Error('offline');
      },
    });
    fireEvent.change(screen.getByLabelText('First name'), {
      target: { value: 'Grace' },
    });
    fireEvent.click(saveButton());

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(
      (screen.getByLabelText('First name') as HTMLInputElement).value,
    ).toBe('Grace');
  });
});

describe('Account settings — plan and payment', () => {
  it('states the plan name, price, cadence, and what it includes', () => {
    renderPrefs();
    expect(screen.getAllByText(PLANS.free.name).length).toBeGreaterThan(0);
    expect(screen.getByText('$0')).toBeTruthy();
    expect(screen.getAllByText(/\/ month/).length).toBeGreaterThan(0);
    for (const item of PLANS.free.includes) {
      expect(screen.getByText(item)).toBeTruthy();
    }
  });

  it('shows quota used against the enforced limit', () => {
    renderPrefs();
    expect(screen.getByText(/1 of 3 resumes used/)).toBeTruthy();
  });

  it('advertises no allowance the meter would not honor', () => {
    renderPrefs({ usage: { ...usage, plan: 'pro', limit: PLANS.pro.limit } });
    /*
     * The reference design said "Unlimited" for the ALLOWANCE, which the meter
     * caps on every plan. Narrowed from "the word appears nowhere" to that:
     * uncapped things — editing, template changes — may say so truthfully.
     */
    for (const el of screen.queryAllByText(/unlimited/i)) {
      expect(el.textContent).not.toMatch(
        /tailored resume|cover letter|per month|each month/i,
      );
    }
    /* The catalog owns the sentence; this asserts the page shows THAT one. */
    const advertised = PLANS.pro.includes.find((l) =>
      l.startsWith(`${PLANS.pro.limit} `),
    )!;
    expect(advertised.startsWith(`${PLANS.pro.limit} `)).toBe(true);
    expect(screen.getByText(readAs(advertised))).toBeTruthy();
  });

  it('offers a retry when the plan lookup failed', () => {
    render(
      <MemoryRouter>
        <Preferences
          profile={profile}
          usage={null}
          usageError
          onRetryUsage={vi.fn()}
          signOut={vi.fn(async () => undefined)}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });
});

describe('Account settings — buying', () => {
  const active = (
    plan: UsageView['plan'],
    endsOn = '2026-08-28T00:00:00Z',
  ) => ({
    ...usage,
    plan,
    limit: PLANS[plan].limit,
    subscription: {
      status: 'active' as const,
      current_period_end: endsOn,
      cancel_at_period_end: false,
    },
  });

  it('reaches the purchase through the shared plan surface', () => {
    renderPrefs();
    const link = screen.getByRole('link', { name: /see plans/i });
    expect(link.getAttribute('href')).toBe('/upgrade');
  });

  it('lists no catalog of its own', () => {
    /*
     * The account screen shows the plan you are ON. What plans EXIST is
     * commercial content, presented once in the /plans modal — a second list
     * here is the drift #26 removed, and it had already diverged from the
     * marketing page's.
     */
    renderPrefs({ usage: active('starter') });
    expect(screen.queryByRole('button', { name: 'Choose' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Buy' })).toBeNull();
    expect(screen.queryByText(PLANS.pro.name)).toBeNull();
  });

  it('states the credit balance and how it is spent', () => {
    renderPrefs({ usage: { ...usage, credits: 2 } });
    const credits = screen.getByText(/2 extra resumes/i).closest('p');
    expect(credits).toBeTruthy();
    expect(credits?.textContent).toMatch(/after your plan allowance runs out/i);
    expect(credits?.textContent).toMatch(/never expire/i);
  });

  it('shows the renewal date for an active subscription', () => {
    renderPrefs({ usage: active('starter') });
    expect(screen.getByText(/renews on/i)).toBeTruthy();
  });
});

describe('Account settings — cancelling', () => {
  const active = {
    ...usage,
    plan: 'pro' as const,
    limit: PLANS.pro.limit,
    subscription: {
      status: 'active' as const,
      current_period_end: '2026-08-28T00:00:00Z',
      cancel_at_period_end: false,
    },
  };

  it('requires a confirmation that states when access ends', async () => {
    const onCancelSubscription = vi.fn(async () => undefined);
    renderPrefs({ usage: active, onCancelSubscription });

    fireEvent.click(
      screen.getByRole('button', { name: /cancel subscription/i }),
    );
    // The dialog must say what is lost and when, before anything happens.
    await waitFor(() =>
      expect(screen.getByText(/allowance stays available until/i)).toBeTruthy(),
    );
    expect(onCancelSubscription).not.toHaveBeenCalled();

    // The page behind a modal is hidden from assistive technology, so the
    // confirmation is the only "Cancel subscription" left to press.
    const confirm = within(screen.getByRole('dialog')).getByRole('button', {
      name: /cancel subscription/i,
    });
    fireEvent.click(confirm);
    await waitFor(() => expect(onCancelSubscription).toHaveBeenCalled());
  });

  it('shows the end date and no cancel control once pending', () => {
    renderPrefs({
      usage: {
        ...active,
        subscription: { ...active.subscription, cancel_at_period_end: true },
      },
    });
    expect(screen.getByRole('status').textContent).toMatch(/available until/i);
    expect(
      screen.queryByRole('button', { name: /cancel subscription/i }),
    ).toBeNull();
  });

  it('calls a hand-granted plan complimentary, with nothing to cancel', () => {
    renderPrefs({
      usage: {
        ...active,
        subscription: { ...active.subscription, complimentary: true },
      },
    });
    expect(screen.getByText(/complimentary.*no charge/i)).toBeTruthy();
    expect(screen.queryByText(/billed every/i)).toBeNull();
    expect(screen.queryByText(/renews on/i)).toBeNull();
    expect(
      screen.queryByRole('button', { name: /cancel subscription/i }),
    ).toBeNull();
  });

  it('offers no cancel control without a subscription', () => {
    renderPrefs();
    expect(
      screen.queryByRole('button', { name: /cancel subscription/i }),
    ).toBeNull();
  });
});

describe('Account settings — purchase history', () => {
  it('lists what was bought, for how much, and when', () => {
    renderPrefs({
      purchases: [
        {
          id: 'p1',
          item: { kind: 'credits', quantity: 10 },
          amount_cents: creditsAmountCents(10),
          currency: 'USD',
          status: 'completed',
          created_at: '2026-07-20T00:00:00.000Z',
        },
      ],
    });
    const history = screen
      .getByRole('heading', { name: 'Purchase history' })
      .closest('div');
    expect(history).toBeTruthy();
    const list = within(history as HTMLElement);
    /* The row says what was received, and the amount is the catalog's. */
    expect(list.getByText('10 resume credits')).toBeTruthy();
    expect(list.getByText(formatPrice(creditsAmountCents(10)))).toBeTruthy();
  });

  it('reads as empty rather than broken with no purchases', () => {
    renderPrefs({ purchases: [] });
    expect(screen.getByText(/no purchases yet/i)).toBeTruthy();
  });
});

/**
 * Matches an element by the text it READS AS, ignoring how that text is split
 * across children — a leading figure is wrapped in its own element.
 */
function readAs(expected: string) {
  return (_content: string, element: Element | null): boolean => {
    if (!element) return false;
    const own = element.textContent?.replace(/\s+/g, ' ').trim();
    if (own !== expected) return false;
    return !Array.from(element.children).some(
      (child) => child.textContent?.replace(/\s+/g, ' ').trim() === expected,
    );
  };
}

describe('the app language', () => {
  it('switches at once and saves the choice to the account', async () => {
    const { onSaveProfile } = renderPrefs();
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'Español', pressed: false }),
    );

    expect(getLocale()).toBe('es');
    expect(document.documentElement.lang).toBe('es');
    expect(
      await screen.findByRole('heading', { name: 'Configuración' }),
    ).toBeTruthy();
    expect(onSaveProfile).toHaveBeenCalledWith({ locale: 'es' });
  });

  it('says so when the account does not keep the choice', async () => {
    renderPrefs({
      onSaveProfile: vi.fn(async () => Promise.reject(new Error('down'))),
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Español', pressed: false }),
    );

    expect(getLocale()).toBe('es');
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /no pudimos guardarlo en tu cuenta/,
    );
  });
});
