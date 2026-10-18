import { useState, type FormEvent } from 'react';
import { Field, Input, Tabs } from '../../ui/index.js';
import type { AuthActions } from './actions.js';
import { authErrorMessage, isEmailAlreadyInUse } from './authErrors.js';
import { GoogleMark } from './GoogleMark.js';
import { m } from '../../i18n/index.js';
import { IconEye, IconEyeOff } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';

type Mode = 'signin' | 'create';

/**
 * The heading pair, per mode. A greeting rather than a restatement of the tab:
 * the tab says which form this is, so the heading is free to be the friendly
 * half — and the subline answers the question the visitor actually has, which
 * is what happens next, not what the button is called.
 */
const COPY: Record<
  Mode,
  { title: () => string; body: () => string; submit: () => string }
> = {
  signin: {
    title: m.auth_signin_title,
    body: m.auth_signin_body,
    submit: m.auth_sign_in,
  },
  create: {
    title: m.auth_create_title,
    body: m.auth_create_body,
    submit: m.auth_create_account,
  },
};

export interface SignInFormProps {
  actions: AuthActions;
  /** Switch the entry surface to the password-reset view. */
  onForgotPassword: () => void;
  /** Called after any successful authentication (sign-in or create). */
  onAuthenticated?: () => void;
}

/** Tabbed Sign in / Create account form with Google + email/password. */
export function SignInForm({
  actions,
  onForgotPassword,
  onAuthenticated,
}: SignInFormProps) {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestSignIn, setSuggestSignIn] = useState(false);

  const copy = COPY[mode];

  async function run(op: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setSuggestSignIn(false);
    try {
      await op();
      onAuthenticated?.();
    } catch (err) {
      setError(authErrorMessage(err));
      if (mode === 'create' && isEmailAlreadyInUse(err)) setSuggestSignIn(true);
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run(() =>
      mode === 'signin'
        ? actions.signInWithEmail(email, password)
        : actions.createAccount(email, password),
    );
  }

  return (
    <div className="auth-form">
      <header className="auth-form__head">
        <h2>{copy.title()}</h2>
        <p className="muted">{copy.body()}</p>
      </header>

      <Tabs
        className="auth-form__tabs"
        aria-label={m.auth_mode_tabs()}
        value={mode}
        onChange={(id) => {
          setMode(id as Mode);
          setError(null);
          setSuggestSignIn(false);
          // The reveal is a per-entry decision, not a preference: carrying it
          // across a mode switch leaves a new account's password on screen.
          setRevealed(false);
        }}
        tabs={[
          { id: 'signin', label: m.auth_sign_in() },
          { id: 'create', label: m.auth_create_account() },
        ]}
      />

      <Button
        className="auth-form__provider"
        variant="outline"
        size="lg"
        onClick={() => void run(() => actions.signInWithGoogle())}
        disabled={busy}
      >
        <GoogleMark />
        {m.auth_google()}
      </Button>

      <p className="auth-divider">
        <span>{m.auth_or_email()}</span>
      </p>

      <form className="stack" onSubmit={onSubmit}>
        <Field label={m.auth_email()}>
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              type="email"
              autoComplete="email"
              placeholder={m.auth_email_placeholder()}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          )}
        </Field>

        <Field
          label={m.auth_password()}
          hint={mode === 'create' ? m.auth_password_rule() : undefined}
          labelAction={
            mode === 'signin' ? (
              <button
                type="button"
                className="auth-link"
                onClick={onForgotPassword}
              >
                {m.auth_forgot()}
              </button>
            ) : undefined
          }
        >
          {({ id, describedBy }) => (
            <span className="auth-password">
              <Input
                id={id}
                aria-describedby={describedBy}
                className="auth-password__input"
                type={revealed ? 'text' : 'password'}
                autoComplete={
                  mode === 'signin' ? 'current-password' : 'new-password'
                }
                placeholder={
                  mode === 'signin'
                    ? m.auth_password_placeholder()
                    : m.auth_password_choose()
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="auth-password__reveal"
                aria-label={
                  revealed ? m.auth_password_hide() : m.auth_password_show()
                }
                aria-pressed={revealed}
                onClick={() => setRevealed((v) => !v)}
              >
                {revealed ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              </button>
            </span>
          )}
        </Field>

        {error && (
          <Alert variant="destructive">
            {error}
            {suggestSignIn && (
              <>
                {' '}
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                    setSuggestSignIn(false);
                  }}
                >
                  {m.auth_switch_to_signin()}
                </button>
              </>
            )}
          </Alert>
        )}

        <Button
          className="auth-form__submit"
          type="submit"
          size="lg"
          loading={busy}
        >
          {copy.submit()}
        </Button>
      </form>
    </div>
  );
}
