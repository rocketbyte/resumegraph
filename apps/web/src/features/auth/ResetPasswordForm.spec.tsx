import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  it('requests a reset and shows a confirmation', async () => {
    const actions = stubActions();
    render(<ResetPasswordForm actions={actions} onBack={vi.fn()} />);
    await submitEmail();
    expect(
      await screen.findByText(/you’ll receive a reset link/i),
    ).toBeTruthy();
    expect(actions.sendPasswordReset).toHaveBeenCalledWith('ada@example.com');
  });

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

  it('offers a way back to sign in', async () => {
    const onBack = vi.fn();
    render(<ResetPasswordForm actions={stubActions()} onBack={onBack} />);
    await submitEmail();
    // Wait for the confirmation view so we click its (single) back control.
    await screen.findByText(/you’ll receive a reset link/i);
    fireEvent.click(screen.getByRole('button', { name: /back to sign in/i }));
    await waitFor(() => expect(onBack).toHaveBeenCalled());
  });
});
