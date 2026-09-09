import { useState, type FormEvent } from 'react';
import { Button, Field, Icon, Input } from '../../ui/index.js';
import type { AuthActions } from './actions.js';

export interface ResetPasswordFormProps {
  actions: AuthActions;
  /** Return to the sign-in form. */
  onBack: () => void;
}

/**
 * Forgot-password flow. Shows the SAME confirmation whether or not the email is
 * registered, so account existence is never disclosed (matches Firebase default).
 */
export function ResetPasswordForm({ actions, onBack }: ResetPasswordFormProps) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await actions.sendPasswordReset(email);
    } catch {
      // Swallow provider errors (incl. user-not-found) — do not reveal whether
      // the account exists. The confirmation is identical either way.
    } finally {
      setBusy(false);
      setSent(true);
    }
  }

  if (sent) {
    return (
      <div className="auth-form">
        <header className="auth-form__head">
          <span className="auth-form__glyph" aria-hidden="true">
            <Icon name="mail" size={22} />
          </span>
          <h2>Check your inbox</h2>
          <p className="muted">
            If an account exists for that email, a reset link is on its way. It
            can take a minute to arrive.
          </p>
        </header>
        <Button variant="secondary" size="lg" onClick={onBack}>
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="auth-form">
      <header className="auth-form__head">
        <h2>Reset your password</h2>
        <p className="muted">
          Enter your email and we’ll send you a link to set a new one.
        </p>
      </header>

      <form className="stack" onSubmit={onSubmit}>
        <Field label="Email">
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          )}
        </Field>
        <Button
          className="auth-form__submit"
          type="submit"
          size="lg"
          loading={busy}
        >
          Send reset link
        </Button>
      </form>

      <button type="button" className="auth-form__back" onClick={onBack}>
        <Icon name="arrow_back" size={16} />
        Back to sign in
      </button>
    </div>
  );
}
