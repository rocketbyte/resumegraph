import { useRef, useState, type FormEvent } from 'react';
import { signInWithEmail } from '../auth.js';
import { authErrorMessage } from '../features/auth/authErrors.js';
import { m } from '../i18n/index.js';
import {
  AccountExistsError,
  claimGuest,
  guestToken,
  linkWithEmail,
  linkWithGoogle,
} from './session.js';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

/** What the prompt does to the account, injectable so tests avoid Firebase. */
export interface GuestAccountActions {
  linkWithGoogle(): Promise<void>;
  linkWithEmail(email: string, password: string): Promise<void>;
  /** The guest's own ID token, read BEFORE signing in to another account. */
  guestToken(): Promise<string | null>;
  signInWithEmail(email: string, password: string): Promise<void>;
  /** Move the guest's documents into the account now signed in. */
  claim(guestToken: string): Promise<void>;
}

export const realGuestAccountActions: GuestAccountActions = {
  linkWithGoogle,
  linkWithEmail,
  guestToken,
  signInWithEmail,
  /*
   * Signing in to the existing account already swapped the guest pages for the
   * app, which may have read the document before it moved. One reload once it
   * has moved shows it as the account's.
   */
  claim: async (token) => {
    await claimGuest(token);
    window.location.reload();
  },
};

type Step =
  | { kind: 'form' }
  | { kind: 'exists-google'; signInExisting?: () => Promise<void> }
  | { kind: 'exists-password' };

export interface GuestSignUpDialogProps {
  open: boolean;
  onClose: () => void;
  /** The guest is now an account — linked, or signed in with their work claimed. */
  onAccount: () => void;
  actions?: GuestAccountActions;
}

/**
 * Sign-up for a guest (`guest-try-before-signup`, #117).
 *
 * The credential is LINKED to the guest's account, so the document they are
 * working on stays exactly where it is. When the email or Google account
 * already has an account, they sign in to it instead and their work is
 * claimed into it — the guest's token is read first, because signing in to
 * the other account replaces it.
 */
export function GuestSignUpDialog({
  open,
  onClose,
  onAccount,
  actions = realGuestAccountActions,
}: GuestSignUpDialogProps) {
  const [step, setStep] = useState<Step>({ kind: 'form' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /* Held so a failed claim can be tried again without the guest session. */
  const heldToken = useRef<string | null>(null);

  function reset() {
    setStep({ kind: 'form' });
    setPassword('');
    setError(null);
    heldToken.current = null;
  }

  async function attempt(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
      reset();
      onAccount();
    } catch (e) {
      if (e instanceof AccountExistsError) {
        setStep(
          e.method === 'google'
            ? { kind: 'exists-google', signInExisting: e.signInExisting }
            : { kind: 'exists-password' },
        );
      } else if (e instanceof ClaimFailed) {
        setError(m.guest_claim_failed());
      } else {
        setError(authErrorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  }

  /** Sign in to the existing account, then claim the guest's work into it. */
  async function signInAndClaim(signIn: () => Promise<void>) {
    heldToken.current ??= await actions.guestToken();
    if (heldToken.current === null) throw new ClaimFailed();
    await signIn();
    try {
      await actions.claim(heldToken.current);
    } catch {
      throw new ClaimFailed();
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (step.kind === 'exists-password') {
      void attempt(() =>
        signInAndClaim(() => actions.signInWithEmail(email, password)),
      );
    } else {
      void attempt(() => actions.linkWithEmail(email, password));
    }
  }

  const exists = step.kind !== 'form';

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) return;
        reset();
        onClose();
      }}
    >
      <DialogContent showCloseButton={false} closeLabel={m.common_close()}>
        <DialogHeader>
          <DialogTitle>{m.guest_signup_title()}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className="grid gap-(--space-4)">
            <p className="leading-[1.55] text-(--color-text-muted)">
              {step.kind === 'exists-google'
                ? m.guest_exists_google()
                : step.kind === 'exists-password'
                  ? m.guest_exists_email()
                  : m.guest_signup_lede()}
            </p>

            {step.kind === 'exists-google' ? (
              <Button
                loading={busy}
                disabled={busy || !step.signInExisting}
                onClick={() => {
                  const existing = step.signInExisting;
                  if (existing) void attempt(() => signInAndClaim(existing));
                }}
              >
                {m.guest_sign_in_keep()}
              </Button>
            ) : (
              <>
                {!exists && (
                  <>
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void attempt(() => actions.linkWithGoogle())
                      }
                    >
                      {m.auth_google()}
                    </Button>
                    <p className="text-center text-(length:--text-sm) text-(--color-text-subtle)">
                      {m.auth_or_email()}
                    </p>
                  </>
                )}
                <form className="grid gap-(--space-3)" onSubmit={submit}>
                  <Field>
                    <FieldLabel>{m.auth_email()}</FieldLabel>
                    <Input
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      readOnly={exists}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel>
                      {exists ? m.auth_password() : m.auth_password_choose()}
                    </FieldLabel>
                    <Input
                      type="password"
                      autoComplete={
                        exists ? 'current-password' : 'new-password'
                      }
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    {exists
                      ? undefined
                      : m.auth_password_rule() && (
                          <FieldDescription>
                            {exists ? undefined : m.auth_password_rule()}
                          </FieldDescription>
                        )}
                  </Field>
                  <Button type="submit" loading={busy} disabled={busy}>
                    {exists ? m.guest_sign_in_keep() : m.auth_create_account()}
                  </Button>
                </form>
              </>
            )}

            {error && (
              <p
                className="text-(length:--text-sm) text-(--color-danger)"
                role="alert"
              >
                {error}
              </p>
            )}
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/** Signed in to the account, but the guest's work could not be moved yet. */
class ClaimFailed extends Error {
  constructor() {
    super('claim failed');
    this.name = 'ClaimFailed';
  }
}
