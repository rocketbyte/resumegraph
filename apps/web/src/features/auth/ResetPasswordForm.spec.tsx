import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ResetPasswordForm } from './ResetPasswordForm';
import type { AuthActions } from './actions';

/** A Firebase-shaped error (Error carrying a `code`). */
function fbError(code: string): Error {
  return Object.assign(new Error(code), { code });
}

function stubActions(overrides: Partial<AuthActions> = {}): AuthActions {
  return {
    signInWithGoogle: vi.fn(async () => undefined),
    signInWithEmail: vi.fn(async () => undefined),
    createAccount: vi.fn(async () => undefined),
    sendPasswordReset: vi.fn(async () => undefined),
    ...overrides,
  };
}

async function submitEmail(value = 'ada@example.com') {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));
}

describe('ResetPasswordForm', () => {
  it('shows the same confirmation whether or not the email exists (no enumeration)', async () => {
    const actions = stubActions({
      sendPasswordReset: vi.fn(async () => {
        throw fbError('auth/user-not-found');
      }),
    });
    render(<ResetPasswordForm actions={actions} onBack={vi.fn()} />);
    await submitEmail('unknown@example.com');
    expect(
      await screen.findByText(/you’ll receive a reset link/i),
    ).toBeTruthy();
  });
});
