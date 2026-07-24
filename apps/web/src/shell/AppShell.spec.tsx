import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { UsageView, UserProfile } from '@cvgs/core';
import { AppShell } from './AppShell';
import type { AccountClient } from '../api';

const profile: UserProfile = {
  uid: 'u1',
  email: 'ada@example.com',
  created_at: '2026-01-01T00:00:00.000Z',
};
const usage: UsageView = {
  plan: 'free',
  limit: 3,
  used: 1,
  remaining: 2,
  period: '2026-07',
};

function stubAccount(overrides: Partial<AccountClient> = {}): AccountClient {
  return {
    getMe: async () => profile,
    getUsage: async () => usage,
    ...overrides,
  };
}

function renderShell(
  opts: { client?: AccountClient; signOut?: () => Promise<void>; path?: string } = {},
) {
  return render(
    <MemoryRouter initialEntries={[opts.path ?? '/']}>
      <AppShell
        accountClient={opts.client ?? stubAccount()}
        signOut={opts.signOut ?? vi.fn(async () => undefined)}
      />
    </MemoryRouter>,
  );
}

describe('AppShell', () => {
  it('renders the primary navigation', async () => {
    renderShell();
    expect(await screen.findByRole('link', { name: 'Dashboard' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Resumes' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Cover letters' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Preferences' })).toBeTruthy();
  });

  it('routes to a section without a full reload', async () => {
    renderShell();
    fireEvent.click(await screen.findByRole('link', { name: 'Cover letters' }));
    expect(await screen.findByRole('heading', { name: 'Cover letters' })).toBeTruthy();
  });

  it('redirects an unknown path to the Dashboard', async () => {
    renderShell({ path: '/nope' });
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeTruthy();
  });

  it('degrades the dashboard usage card and retries on failure', async () => {
    let calls = 0;
    const client = stubAccount({
      getUsage: async () => {
        calls += 1;
        if (calls === 1) throw new Error('boom');
        return usage;
      },
    });
    renderShell({ client });
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByText(/of 3 runs left/i)).toBeTruthy());
  });

  it('Preferences: theme control applies and sign-out is invoked', async () => {
    const signOut = vi.fn(async () => undefined);
    renderShell({ signOut, path: '/preferences' });
    // Appearance control switches the theme.
    fireEvent.click((await screen.findAllByRole('button', { name: 'Dark' }))[0]);
    await waitFor(() =>
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark'),
    );
    // Sign out from the Session card.
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(signOut).toHaveBeenCalled();
  });

  it('Preferences: delete-account affordance never deletes on its own', async () => {
    renderShell({ path: '/preferences' });
    fireEvent.click(await screen.findByRole('button', { name: 'Delete account' }));
    // A dialog appears explaining it is not yet available — no deletion happens.
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/isn’t available just yet/i)).toBeTruthy();
  });
});
