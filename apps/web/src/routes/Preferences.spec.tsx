import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  PACKS,
  PLANS,
  type CheckoutItem,
  type PurchaseView,
  type UsageView,
  type UserProfile,
} from '@cvgs/core';
import { Preferences } from './Preferences';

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
    }) => Promise<UserProfile>;
    onCheckout?: (item: CheckoutItem) => Promise<string>;
    onCancelSubscription?: () => Promise<void>;
    purchases?: PurchaseView[];
  } = {},
) {
  const onSaveProfile =
    opts.onSaveProfile ??
    vi.fn(async (input: { first_name?: string; last_name?: string }) => ({
      ...profile,
      ...input,
    }));
  render(
    <Preferences
      profile={opts.profile === undefined ? profile : opts.profile}
      usage={opts.usage === undefined ? usage : opts.usage}
      onSaveProfile={onSaveProfile}
      onCheckout={opts.onCheckout}
      onCancelSubscription={opts.onCancelSubscription}
      purchases={opts.purchases}
      signOut={vi.fn(async () => undefined)}
    />,
  );
  return { onSaveProfile };
}

const saveButton = () =>
  screen.getByRole('button', { name: 'Save Changes' }) as HTMLButtonElement;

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
    expect(screen.getByText(/1 of 3 tailoring runs used/)).toBeTruthy();
  });

  it('advertises no allowance the meter would not honor', () => {
    renderPrefs({ usage: { ...usage, plan: 'pro', limit: PLANS.pro.limit } });
    // The reference design said "Unlimited" — the meter caps every plan.
    expect(screen.queryByText(/unlimited/i)).toBeNull();
    expect(
      screen.getByText(`${PLANS.pro.limit} tailored resumes per month`),
    ).toBeTruthy();
  });

  it('offers a retry when the plan lookup failed', () => {
    render(
      <Preferences
        profile={profile}
        usage={null}
        usageError
        onRetryUsage={vi.fn()}
        signOut={vi.fn(async () => undefined)}
      />,
    );
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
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

  it('sends the buyer to the provider when they choose a plan', async () => {
    const onCheckout = vi.fn(
      async (_item: CheckoutItem) => 'https://paypal.test/approve',
    );
    renderPrefs({ onCheckout });

    fireEvent.click(screen.getAllByRole('button', { name: 'Choose' })[0]);

    await waitFor(() =>
      expect(onCheckout).toHaveBeenCalledWith({
        kind: 'subscription',
        plan: 'starter',
      }),
    );
  });

  it('offers the one-time pack with what it grants', () => {
    renderPrefs({ onCheckout: vi.fn(async () => 'x') });
    expect(screen.getByText(PACKS.single.name)).toBeTruthy();
    expect(screen.getByText(/never expires/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Buy' })).toBeTruthy();
  });

  it('marks the current plan as current rather than purchasable', () => {
    renderPrefs({ usage: active('pro'), onCheckout: vi.fn(async () => 'x') });
    // Pro is the caller's plan, so only Starter is offered.
    const choose = screen.getAllByRole('button', { name: 'Choose' });
    expect(choose).toHaveLength(1);
    expect(screen.getAllByText('Current').length).toBeGreaterThan(0);
  });

  it('reports a failed checkout without implying a charge', async () => {
    renderPrefs({
      onCheckout: vi.fn(async () => {
        throw new Error('nope');
      }),
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Choose' })[0]);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(
        /nothing was charged/i,
      ),
    );
  });

  it('states the credit balance and how it is spent', () => {
    renderPrefs({ usage: { ...usage, credits: 2 } });
    const credits = screen.getByText(/2 extra resumes/i).closest('p');
    expect(credits).toBeTruthy();
    expect(credits?.textContent).toMatch(
      /after your monthly allowance runs out/i,
    );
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

    const [, confirm] = screen.getAllByRole('button', {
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
    expect(screen.getByRole('status').textContent).toMatch(/runs until/i);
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
          item: { kind: 'one_time', pack: 'single' },
          amount_cents: 200,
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
    expect(list.getByText(PACKS.single.name)).toBeTruthy();
    expect(list.getByText('$2')).toBeTruthy();
  });

  it('reads as empty rather than broken with no purchases', () => {
    renderPrefs({ purchases: [] });
    expect(screen.getByText(/no purchases yet/i)).toBeTruthy();
  });
});
