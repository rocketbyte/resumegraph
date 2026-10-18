import { useState, type FormEvent } from 'react';
import type { AuthActions } from './actions.js';
import { authErrorMessage, isEmailAlreadyInUse } from './authErrors.js';
import { GoogleMark } from './GoogleMark.js';
import { m } from '../../i18n/index.js';
import { IconEye, IconEyeOff } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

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
    <div className="flex flex-col gap-(--space-4)">
      <header className="flex flex-col gap-(--space-1)">
        <h2 className="font-heading text-(length:--text-xl) font-bold tracking-(--tracking-snug)">
          {copy.title()}
        </h2>
        <p className="text-(--color-text-muted) text-(length:--text-sm)">
          {copy.body()}
        </p>
      </header>

      {/* Two equal halves: a two-option switch reads as one only when both
          options are the same size. */}
      <Tabs
        value={mode}
        onValueChange={(id) => {
          setMode(id as Mode);
          setError(null);
          setSuggestSignIn(false);
          // The reveal is a per-entry decision, not a preference: carrying it
          // across a mode switch leaves a new account's password on screen.
          setRevealed(false);
        }}
      >
        <TabsList
          variant="default"
          aria-label={m.auth_mode_tabs()}
          className="w-full"
        >
          <TabsTrigger value="signin">{m.auth_sign_in()}</TabsTrigger>
          <TabsTrigger value="create">{m.auth_create_account()}</TabsTrigger>
        </TabsList>
      </Tabs>

      <Button
        className="w-full"
        variant="outline"
        size="lg"
        onClick={() => void run(() => actions.signInWithGoogle())}
        disabled={busy}
      >
        <GoogleMark />
        {m.auth_google()}
      </Button>

      <p className="flex items-center gap-(--space-3) before:h-px before:flex-1 before:bg-(--color-border) before:content-[''] after:h-px after:flex-1 after:bg-(--color-border) after:content-['']">
        <span className="text-(length:--text-xs) font-medium tracking-(--tracking-caps) text-(--color-text-muted) uppercase">
          {m.auth_or_email()}
        </span>
      </p>

      <form className="flex flex-col gap-(--space-4)" onSubmit={onSubmit}>
        <Field>
          <FieldLabel>{m.auth_email()}</FieldLabel>
          <Input
            type="email"
            autoComplete="email"
            placeholder={m.auth_email_placeholder()}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>

        <Field>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel>{m.auth_password()}</FieldLabel>
            {mode === 'signin' ? (
              <button
                type="button"
                className="cursor-pointer bg-transparent p-0 text-(length:--text-sm) font-medium text-(--color-accent) hover:text-(--color-accent-hover) hover:underline"
                onClick={onForgotPassword}
              >
                {m.auth_forgot()}
              </button>
            ) : undefined}
          </div>
          <span className="relative block">
            <Input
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
              className="absolute end-(--space-2) top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-(--radius-sm) bg-transparent text-(--color-text-muted) transition-[color] duration-(--dur-fast) ease-(--ease-out) hover:text-(--color-text)"
              aria-label={
                revealed ? m.auth_password_hide() : m.auth_password_show()
              }
              aria-pressed={revealed}
              onClick={() => setRevealed((v) => !v)}
            >
              {revealed ? <IconEyeOff size={18} /> : <IconEye size={18} />}
            </button>
          </span>
          {mode === 'create' && (
            <FieldDescription>{m.auth_password_rule()}</FieldDescription>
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
                  className="cursor-pointer bg-transparent p-0 text-(length:--text-sm) font-medium text-(--color-accent) hover:text-(--color-accent-hover) hover:underline"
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

        <Button className="w-full" type="submit" size="lg" loading={busy}>
          {copy.submit()}
        </Button>
      </form>
    </div>
  );
}
