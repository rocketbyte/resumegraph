import { useState, type FormEvent } from 'react';
import { Alert, Button, Field, Input, Tabs } from '../../ui/index.js';
import type { AuthActions } from './actions.js';
import { authErrorMessage, isEmailAlreadyInUse } from './authErrors.js';

type Mode = 'signin' | 'create';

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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestSignIn, setSuggestSignIn] = useState(false);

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
    <div className="stack">
      <Tabs
        aria-label="Sign in or create account"
        value={mode}
        onChange={(id) => {
          setMode(id as Mode);
          setError(null);
          setSuggestSignIn(false);
        }}
        tabs={[
          { id: 'signin', label: 'Sign in' },
          { id: 'create', label: 'Create account' },
        ]}
      />

      <Button
        variant="secondary"
        onClick={() => void run(() => actions.signInWithGoogle())}
        disabled={busy}
      >
        Continue with Google
      </Button>

      <p className="or">or</p>

      <form className="stack" onSubmit={onSubmit}>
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

        <Field
          label="Password"
          hint={mode === 'create' ? 'At least 6 characters.' : undefined}
        >
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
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
                  className="ui-btn ui-btn--ghost ui-btn--sm"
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

        <Button type="submit" loading={busy}>
          {mode === 'signin' ? 'Sign in' : 'Create account'}
        </Button>
      </form>

      {mode === 'signin' && (
        <button
          type="button"
          className="ui-btn ui-btn--ghost ui-btn--sm"
          onClick={onForgotPassword}
        >
          Forgot password?
        </button>
      )}
    </div>
  );
}
