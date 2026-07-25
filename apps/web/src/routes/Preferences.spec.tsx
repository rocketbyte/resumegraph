import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PLANS, type UsageView, type UserProfile } from '@cvgs/core';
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
};

function renderPrefs(
  opts: {
    profile?: UserProfile | null;
    usage?: UsageView | null;
    onSaveProfile?: (input: {
      first_name?: string;
      last_name?: string;
    }) => Promise<UserProfile>;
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
    expect(screen.getByText(PLANS.free.name)).toBeTruthy();
    expect(screen.getByText('$0')).toBeTruthy();
    expect(screen.getByText(/\/ month/)).toBeTruthy();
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

  it('offers plan change as visibly unavailable rather than inert', () => {
    renderPrefs();
    expect(
      (screen.getByRole('button', { name: 'Change plan' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      screen.getAllByText(/billing isn’t connected yet/i).length,
    ).toBeGreaterThan(0);
  });

  it('implies no payment method, renewal, or cancellation', () => {
    renderPrefs();
    expect(screen.getByText(/no payment method is connected/i)).toBeTruthy();
    expect(screen.queryByText(/next billing/i)).toBeNull();
    expect(
      screen.queryByRole('button', { name: /cancel subscription/i }),
    ).toBeNull();
    expect(screen.queryByText(/•{2,}|\*{4}/)).toBeNull();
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
