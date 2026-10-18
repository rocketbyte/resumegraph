import { useState, type FormEvent } from 'react';
import { Field, Input } from '../../ui/index.js';
import type { AuthActions } from './actions.js';
import { m } from '../../i18n/index.js';
import { IconArrowLeft, IconMail } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';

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
            <IconMail size={22} />
          </span>
          <h2>{m.auth_reset_sent_title()}</h2>
          <p className="muted">{m.auth_reset_sent_body()}</p>
        </header>
        <Button variant="outline" size="lg" onClick={onBack}>
          {m.auth_back_to_signin()}
        </Button>
      </div>
    );
  }

  return (
    <div className="auth-form">
      <header className="auth-form__head">
        <h2>{m.auth_reset_title()}</h2>
        <p className="muted">{m.auth_reset_body()}</p>
      </header>

      <form className="stack" onSubmit={onSubmit}>
        <Field label={m.auth_email()}>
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
          {m.auth_reset_send()}
        </Button>
      </form>

      <button type="button" className="auth-form__back" onClick={onBack}>
        <IconArrowLeft size={16} />
        {m.auth_back_to_signin()}
      </button>
    </div>
  );
}
