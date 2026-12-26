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
} from '@resumegraph/core';
import { Preferences } from './Preferences';
import { getLocale } from '../paraglide/runtime.js';
import { setActiveZone } from '../i18n/index.js';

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
      time_zone?: string;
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

describe('Account settings — time zone', () => {
  const choose = async (city: string) => {
    fireEvent.click(screen.getByRole('button', { name: /UTC.*now/ }));
    fireEvent.change(await screen.findByRole('combobox'), {
      target: { value: city },
    });
    fireEvent.click(screen.getByRole('option', { name: new RegExp(city) }));
  };

  it('saves the chosen zone and shows it at once', async () => {
    setActiveZone('America/Santo_Domingo');
    const { onSaveProfile } = renderPrefs();
    await choose('Madrid');

    expect(onSaveProfile).toHaveBeenCalledWith({ time_zone: 'Europe/Madrid' });
    expect(screen.getByRole('button', { name: /^Madrid/ })).toBeTruthy();
  });

  it('returns to the saved zone when the save fails', async () => {
    setActiveZone('America/Santo_Domingo');
    renderPrefs({
      onSaveProfile: async () => {
        throw new Error('offline');
      },
    });
    await choose('Madrid');

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Santo Domingo/ })).toBeTruthy();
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

describe('Account settings — a plan with one limit', () => {
  it('shows the resumes used, the day they return, and what is unlimited', () => {
    renderPrefs({
      usage: {
        ...usage,
        plan: 'pro',
        limit: 300,
        used: 88,
        remaining: 212,
        period: '2026-12',
      },
    });
    expect(screen.getByText(/88 of 300 resumes used/i)).toBeTruthy();
    expect(screen.getByText(/212 left.*resets January 1/i)).toBeTruthy();
    expect(
      screen.getByText(
        /^unlimited: cover letters, translations, career profile, assessments and downloads$/i,
      ),
    ).toBeTruthy();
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

  it('tells a cancelled plan’s last allowance day apart from the plan’s own end', () => {
    renderPrefs({
      usage: {
        ...active,
        renews: false,
        subscription: {
          status: 'cancelled',
          current_period_end: '2026-10-15T12:00:00Z',
          cancel_at_period_end: true,
        },
      },
    });
    const text = document.body.textContent;
    expect(text).toMatch(/available until Jul 31, 2026/i);
    expect(text).toMatch(/plan ends on Oct 15, 2026/i);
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
    expect(
      screen.getByRole('heading', { name: 'Purchase history' }),
    ).toBeTruthy();
    /* One row says what was received, and the amount is the catalog's. */
    const row = screen
      .getAllByRole('listitem')
      .find((li) => within(li).queryByText('10 resume credits'));
    expect(row).toBeTruthy();
    expect(
      within(row as HTMLElement).getByText(formatPrice(creditsAmountCents(10))),
    ).toBeTruthy();
  });
});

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
});
