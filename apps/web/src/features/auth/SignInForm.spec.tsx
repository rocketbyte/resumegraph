import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SignInForm } from './SignInForm';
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

function fillCredentials(email = 'ada@example.com', password = 'hunter2') {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: password },
  });
}

describe('SignInForm', () => {
  it('signs in with email/password and reports success', async () => {
    const actions = stubActions();
    const onAuthenticated = vi.fn();
    render(
      <SignInForm
        actions={actions}
        onForgotPassword={vi.fn()}
        onAuthenticated={onAuthenticated}
      />,
    );
    fillCredentials();
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(onAuthenticated).toHaveBeenCalled());
    expect(actions.signInWithEmail).toHaveBeenCalledWith(
      'ada@example.com',
      'hunter2',
    );
  });

  it('signs in with Google', async () => {
    const actions = stubActions();
    render(<SignInForm actions={actions} onForgotPassword={vi.fn()} />);
    fireEvent.click(
      screen.getByRole('button', { name: /continue with google/i }),
    );
    await waitFor(() =>
      expect(actions.signInWithGoogle).toHaveBeenCalledOnce(),
    );
  });

  it('shows a pending state and cannot double-submit', async () => {
    let resolve: () => void = () => undefined;
    const actions = stubActions({
      signInWithEmail: vi.fn(() => new Promise<void>((r) => (resolve = r))),
    });
    render(<SignInForm actions={actions} onForgotPassword={vi.fn()} />);
    fillCredentials();
    const btn = screen.getByRole('button', {
      name: 'Sign in',
    }) as HTMLButtonElement;
    fireEvent.click(btn);
    expect(btn.disabled).toBe(true);
    fireEvent.click(btn); // ignored while busy
    resolve();
    await waitFor(() => expect(btn.disabled).toBe(false));
    expect(actions.signInWithEmail).toHaveBeenCalledOnce();
  });

  it('surfaces a friendly error and stays on the form', async () => {
    const actions = stubActions({
      signInWithEmail: vi.fn(async () => {
        throw fbError('auth/wrong-password');
      }),
    });
    render(<SignInForm actions={actions} onForgotPassword={vi.fn()} />);
    fillCredentials();
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(
      await screen.findByText(/incorrect email or password/i),
    ).toBeTruthy();
  });

  it('on duplicate email in create mode, offers switching to sign in', async () => {
    const actions = stubActions({
      createAccount: vi.fn(async () => {
        throw fbError('auth/email-already-in-use');
      }),
    });
    render(<SignInForm actions={actions} onForgotPassword={vi.fn()} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    fillCredentials();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(
      await screen.findByRole('button', { name: /switch to sign in/i }),
    ).toBeTruthy();
  });

  /*
   * A password box the candidate cannot read back is where mistyped passwords
   * come from, and it is the reason a "wrong password" error is so often not
   * one. The reveal is per-entry, never remembered: `type` goes back to
   * `password` on a mode switch so a newly chosen one is not left on screen.
   */
  it('reveals and re-hides the password, and re-hides it on a mode switch', () => {
    render(<SignInForm actions={stubActions()} onForgotPassword={vi.fn()} />);
    const password = screen.getByLabelText('Password') as HTMLInputElement;
    expect(password.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect((screen.getByLabelText('Password') as HTMLInputElement).type).toBe(
      'text',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect((screen.getByLabelText('Password') as HTMLInputElement).type).toBe(
      'password',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    expect((screen.getByLabelText('Password') as HTMLInputElement).type).toBe(
      'password',
    );
  });

  /*
   * "Forgot password?" sits on the password label's row, which is the one place
   * it can be reached without reading past the control it is about — and it is
   * a SIBLING of the `<label>`, so the input still answers to "Password" alone
   * (see `Field`'s `labelAction`).
   */
  it('invokes the forgot-password handler', () => {
    const onForgot = vi.fn();
    render(<SignInForm actions={stubActions()} onForgotPassword={onForgot} />);
    fireEvent.click(screen.getByRole('button', { name: /forgot password/i }));
    expect(onForgot).toHaveBeenCalledOnce();
  });
});
