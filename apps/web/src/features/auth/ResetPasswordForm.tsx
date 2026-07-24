import { useState, type FormEvent } from 'react';
import { Alert, Button, Field, Input } from '../../ui/index.js';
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
      <div className="stack">
        <Alert tone="success">
          If an account exists for that email, a reset link is on its way. Check
          your inbox.
        </Alert>
        <Button variant="secondary" onClick={onBack}>
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <p className="muted">
        Enter your email and we’ll send you a link to reset your password.
      </p>
      <Field label="Email">
        {({ id, describedBy }) => (
          <Input
            id={id}
            aria-describedby={describedBy}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        )}
      </Field>
      <Button type="submit" loading={busy}>
        Send reset link
      </Button>
      <button
        type="button"
        className="ui-btn ui-btn--ghost ui-btn--sm"
        onClick={onBack}
      >
        Back to sign in
      </button>
    </form>
  );
}
