import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getLocale } from '../../paraglide/runtime.js';
import { AuthPage } from './AuthPage';
import type { AuthActions } from './actions';

function stubActions(): AuthActions {
  return {
    signInWithGoogle: vi.fn(async () => undefined),
    signInWithEmail: vi.fn(async () => undefined),
    createAccount: vi.fn(async () => undefined),
    sendPasswordReset: vi.fn(async () => undefined),
  };
}

describe('AuthPage', () => {
  it('swaps the card to password recovery and back', () => {
    render(<AuthPage actions={stubActions()} />);
    fireEvent.click(screen.getByRole('button', { name: /forgot password/i }));
    expect(
      screen.getByRole('button', { name: /send reset link/i }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /back to sign in/i }));
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
  });

  it('switches language in place, keeping what was typed', () => {
    render(<AuthPage actions={stubActions()} />);
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Español' }));

    expect(getLocale()).toBe('es');
    expect(screen.getByText('Empieza gratis')).toBeTruthy();
    expect(
      (screen.getByLabelText('Correo electrónico') as HTMLInputElement).value,
    ).toBe('ada@example.com');
    expect(
      screen
        .getByRole('button', { name: 'Español' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });
});
