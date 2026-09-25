import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getLocale } from '../../paraglide/runtime.js';
import { KNOWLEDGE_BASE } from '@cvgs/core';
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
  it('shows the product value beside the form', () => {
    render(<AuthPage actions={stubActions()} />);
    // The spec's split-layout scenario: value content AND the form, unauthenticated.
    expect(screen.getByLabelText('How Resume Graph works')).toBeTruthy();
    expect(screen.getByText(/your resume should be too/i)).toBeTruthy();
    expect(screen.getByText('Answer a few questions.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
  });

  /*
   * The rule count is READ from the knowledge base, never typed into the copy.
   *
   * `content.ts` states the rule for the marketing site — a figure in copy
   * comes from the catalog that enforces it, so a change to the catalog needs
   * no copy edit and cannot silently leave the page over-promising. The site's
   * hero once advertised three free resumes a month against a limit of one,
   * which is what the rule exists to prevent. The same rule applies here.
   */
  it('takes the rule count from the knowledge base', () => {
    render(<AuthPage actions={stubActions()} />);
    const rules = KNOWLEDGE_BASE.rules.length;
    expect(
      screen.getByText(new RegExp(`${rules} published rules`)),
    ).toBeTruthy();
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
   * the account menu and Preferences both carry it, and until one of them is
   * used the theme follows the operating system.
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
});
