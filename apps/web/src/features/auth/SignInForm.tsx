import { useState, type FormEvent } from 'react';
import { Alert, Button, Field, Icon, Input, Tabs } from '../../ui/index.js';
import type { AuthActions } from './actions.js';
import { authErrorMessage, isEmailAlreadyInUse } from './authErrors.js';
import { GoogleMark } from './GoogleMark.js';

type Mode = 'signin' | 'create';

/**
 * The heading pair, per mode. A greeting rather than a restatement of the tab:
 * the tab says which form this is, so the heading is free to be the friendly
 * half — and the subline answers the question the visitor actually has, which
 * is what happens next, not what the button is called.
 */
const COPY: Record<Mode, { title: string; body: string; submit: string }> = {
  signin: {
    title: 'Welcome back',
    body: 'Sign in to pick up where you left off.',
    submit: 'Sign in',
  },
  create: {
    title: 'Let’s get you set up.',
    body: 'A minute here, then straight into your first match.',
    submit: 'Create account',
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
        <h2>{copy.title}</h2>
        <p className="muted">{copy.body}</p>
      </header>

      <Tabs
        className="auth-form__tabs"
        aria-label="Sign in or create account"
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
          { id: 'signin', label: 'Sign in' },
          { id: 'create', label: 'Create account' },
        ]}
      />

      <Button
        className="auth-form__provider"
        variant="secondary"
        size="lg"
        iconLeft={<GoogleMark />}
        onClick={() => void run(() => actions.signInWithGoogle())}
        disabled={busy}
      >
        Continue with Google
      </Button>

      <p className="auth-divider">
        <span>or continue with email</span>
      </p>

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

        <Field
          label="Password"
          hint={
            mode === 'create'
              ? 'Six characters or more — that’s the only rule.'
              : undefined
          }
          labelAction={
            mode === 'signin' ? (
              <button
                type="button"
                className="auth-link"
                onClick={onForgotPassword}
              >
                Forgot password?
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
                  mode === 'signin' ? 'Your password' : 'Choose a password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="auth-password__reveal"
                aria-label={revealed ? 'Hide password' : 'Show password'}
                aria-pressed={revealed}
                onClick={() => setRevealed((v) => !v)}
              >
                <Icon
                  name={revealed ? 'visibility_off' : 'visibility'}
                  size={18}
                />
              </button>
            </span>
          )}
        </Field>

        {error && (
          <Alert tone="danger">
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
                  Switch to sign in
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
          {copy.submit}
        </Button>
      </form>
    </div>
  );
}
