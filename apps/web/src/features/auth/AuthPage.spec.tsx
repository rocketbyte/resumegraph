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
  it('shows the brand and its one sentence beside the form', () => {
    render(<AuthPage actions={stubActions()} />);
    expect(
      screen.getByText(/told the way each job needs to hear it/i),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
  });

  /*
   * The entry surface speaks in the landing page's voice.
   *
   * `content.ts` rules both of these out by name: the product is not sold on
   * what it refuses to do ("said out loud to a candidate it frames the whole
   * category as untrustworthy"), and "interview" is the internal name for the
   * question step, not the word a candidate is shown. This panel opened with
   * both for as long as nothing checked.
   */
  it('does not sell on the refusal, or call the questions an interview', () => {
    const { container } = render(<AuthPage actions={stubActions()} />);
    const prose = container.textContent ?? '';
    expect(prose).not.toMatch(/invent/i);
    expect(prose).not.toMatch(/interview/i);
  });

  /*
   * The entry screen asks about the account, not about itself.
   *
   * A Light/System/Dark segmented control used to float above the card, so the
   * first decision the product offered a visitor was a question about its own
   * appearance — before they had an account to hold the answer. It is not lost:
   * the account menu and Preferences both carry it. This page is always light.
   */
  it('offers no theme control before sign-in', () => {
    render(<AuthPage actions={stubActions()} />);
    expect(screen.queryByRole('group', { name: /color theme/i })).toBeNull();
    for (const label of ['Light', 'System', 'Dark']) {
      expect(screen.queryByRole('button', { name: label })).toBeNull();
    }
  });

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

  it('leads back to the landing page from the logo, in the language on screen', () => {
    render(<AuthPage actions={stubActions()} />);
    const links = screen.getAllByRole('link', { name: /resume graph/i });
    expect(links.length).toBeGreaterThan(0);
    const home = getLocale() === 'es' ? '/es' : '/';
    for (const link of links) {
      expect(link.getAttribute('href')).toBe(`https://resumegraph.io${home}`);
    }
  });

  it('links the privacy policy and the terms at the bottom', () => {
    render(<AuthPage actions={stubActions()} />);
    const es = getLocale() === 'es';
    expect(
      screen
        .getByRole('link', { name: es ? 'Privacidad' : 'Privacy' })
        .getAttribute('href'),
    ).toBe(`https://resumegraph.io${es ? '/es/privacidad' : '/privacy'}`);
    expect(
      screen
        .getByRole('link', { name: es ? 'Términos' : 'Terms' })
        .getAttribute('href'),
    ).toBe(`https://resumegraph.io${es ? '/es/terminos' : '/terms'}`);
  });

  it('shows reCAPTCHA’s notice only when App Check is configured', () => {
    const { unmount } = render(<AuthPage actions={stubActions()} />);
    expect(
      screen.queryByText(/protected by reCAPTCHA|protegido por reCAPTCHA/),
    ).toBeNull();
    unmount();

    vi.stubEnv('VITE_APP_CHECK_SITE_KEY', 'test-site-key');
    vi.stubEnv('VITE_FIREBASE_APP_ID', '1:0:web:test');
    render(<AuthPage actions={stubActions()} />);
    expect(
      screen.getByText(/protected by reCAPTCHA|protegido por reCAPTCHA/),
    ).toBeTruthy();
    vi.unstubAllEnvs();
  });
});
