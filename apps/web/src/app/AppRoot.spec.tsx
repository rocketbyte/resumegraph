import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  UnauthorizedError,
  type UsageView,
  type UserProfile,
} from '@cvgs/core';
import { AppRoot, type GateAuth } from './AppRoot';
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
  credits: 0,
  subscription: null,
};

function stubAuth(
  overrides: Partial<GateAuth> = {},
): GateAuth & { emit: (v: boolean) => void } {
  let listener: ((v: boolean) => void) | null = null;
  return {
    onAuthChange: (cb) => {
      listener = cb;
      return () => {
        listener = null;
      };
    },
    signOut: vi.fn(async () => undefined),
    emit: (v) => act(() => listener?.(v)),
    ...overrides,
  };
}

function stubAccount(overrides: Partial<AccountClient> = {}): AccountClient {
  return {
    getMe: async () => profile,
    updateMe: async ({ weekly_application_goal: goal, ...input }) => ({
      ...profile,
      ...input,
      ...(goal && { weekly_application_goal: goal }),
    }),
    getUsage: async () => usage,
    deleteAccount: async () => ({ status: 'erased' }),
    exportData: async () => ({ blob: new Blob(['{}']), filename: 'data.json' }),
    ...overrides,
  };
}

describe('AppRoot gate', () => {
  it('shows a resolving spinner before auth is known', () => {
    render(<AppRoot auth={stubAuth()} accountClient={stubAccount()} />);
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Primary' })).toBeNull();
  });

  it('shows the entry page when signed out', () => {
    const auth = stubAuth();
    render(<AppRoot auth={auth} accountClient={stubAccount()} />);
    auth.emit(false);
    expect(
      screen.getByRole('button', { name: /continue with google/i }),
    ).toBeTruthy();
  });

  it('shows the shell when signed in', async () => {
    const auth = stubAuth();
    render(<AppRoot auth={auth} accountClient={stubAccount()} />);
    auth.emit(true);
    expect(
      await screen.findByRole('navigation', { name: 'Primary' }),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: /Documents/ })).toBeTruthy();
  });

  it('degrades to an error state when auth init throws (no white screen)', () => {
    const auth = stubAuth({
      onAuthChange: () => {
        throw new Error('Firebase: Error (auth/invalid-api-key).');
      },
    });
    render(<AppRoot auth={auth} accountClient={stubAccount()} />);
    expect(screen.getByText(/sign-in is unavailable/i)).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('delivers the visitor to the plan they chose before signing in', async () => {
    /*
     * The funnel this change exists for: the marketing page sent them to
     * /plans?plan=pro, they had to sign in first, and the app must not forget
     * what they already decided.
     */
    const auth = stubAuth();
    render(
      <AppRoot
        auth={auth}
        accountClient={stubAccount()}
        requestedPath="/plans?plan=pro"
      />,
    );
    auth.emit(false);
    expect(
      screen.getByRole('button', { name: /continue with google/i }),
    ).toBeTruthy();

    auth.emit(true);
    expect(
      await screen.findByRole('heading', {
        name: 'Choose the plan that fits your search',
      }),
    ).toBeTruthy();
  });

  it('signs out when the shell hits a 401', async () => {
    const auth = stubAuth();
    const client = stubAccount({
      getUsage: async () => {
        throw new UnauthorizedError();
      },
    });
    render(<AppRoot auth={auth} accountClient={client} />);
    auth.emit(true);
    await waitFor(() => expect(auth.signOut).toHaveBeenCalled());
  });
});
