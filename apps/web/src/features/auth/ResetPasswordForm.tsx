import { useState, type FormEvent } from 'react';
import type { AuthActions } from './actions.js';
import { m } from '../../i18n/index.js';
import { IconArrowLeft, IconMail } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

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
      <div className="flex flex-col gap-(--space-4)">
        <header className="flex flex-col gap-(--space-1)">
          <span
            className="mb-(--space-2) grid size-11 place-items-center rounded-(--radius-full) bg-(--color-accent-weak) text-(--color-accent)"
            aria-hidden="true"
          >
            <IconMail size={22} />
          </span>
          <h2 className="font-heading text-(length:--text-xl) font-bold tracking-(--tracking-snug)">
            {m.auth_reset_sent_title()}
          </h2>
          <p className="text-(--color-text-muted) text-(length:--text-sm)">
            {m.auth_reset_sent_body()}
          </p>
        </header>
        <Button variant="outline" size="lg" onClick={onBack}>
          {m.auth_back_to_signin()}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-(--space-4)">
      <header className="flex flex-col gap-(--space-1)">
        <h2 className="font-heading text-(length:--text-xl) font-bold tracking-(--tracking-snug)">
          {m.auth_reset_title()}
        </h2>
        <p className="text-(--color-text-muted) text-(length:--text-sm)">
          {m.auth_reset_body()}
        </p>
      </header>

      <form className="flex flex-col gap-(--space-4)" onSubmit={onSubmit}>
        <Field>
          <FieldLabel>{m.auth_email()}</FieldLabel>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        <Button className="w-full" type="submit" size="lg" loading={busy}>
          {m.auth_reset_send()}
        </Button>
      </form>

      <button
        type="button"
        className="inline-flex cursor-pointer items-center gap-(--space-2) self-center bg-transparent p-(--space-2) text-(length:--text-sm) text-(--color-text-muted) hover:text-(--color-text)"
        onClick={onBack}
      >
        <IconArrowLeft size={16} />
        {m.auth_back_to_signin()}
      </button>
    </div>
  );
}
