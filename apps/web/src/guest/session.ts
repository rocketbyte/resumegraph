import {
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  onIdTokenChanged,
  sendEmailVerification,
  signInAnonymously,
  signInWithCredential,
  type AuthError,
} from 'firebase/auth';
import { getAuthClient, getIdToken } from '../auth.js';
import { jsonRequest } from '../api.js';

/** Where a guest enters: `/try`, from the landing page's buttons. */
export function isGuestEntry(path: string): boolean {
  return /^\/try(?:[/?#]|$)/.test(path);
}

/**
 * The guest pages' own addresses: the entries, tailoring, and a document's
 * preview, editor and interview. Anywhere else, a guest is shown sign-in —
 * never the app.
 */
export function isGuestPage(path: string): boolean {
  const pathname = path.split(/[?#]/, 1)[0] ?? '';
  return (
    isGuestEntry(path) ||
    /^\/resumes\/[^/]+(?:\/(?:editor|interview))?\/?$/.test(pathname)
  );
}

/*
 * The guest session (`guest-try-before-signup`, #117): a Firebase anonymous
 * account — an ordinary, short-lived, signed ID token with no credential behind
 * it. Signing up LINKS a credential to that same account, so its uid and every
 * document under it stay put. The server decides what a guest may do; nothing
 * here grants anything.
 */

/** Start a guest session, unless someone is already signed in. */
export async function ensureGuestSession(): Promise<void> {
  const auth = getAuthClient();
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
}

/**
 * Subscribe to whether the signed-in user is a guest. Linking refreshes the
 * token without signing anyone in or out, so token changes are where a guest
 * becoming an account shows up.
 */
export function onGuestChange(cb: (guest: boolean) => void): () => void {
  return onIdTokenChanged(getAuthClient(), (user) =>
    cb(user?.isAnonymous ?? false),
  );
}

/** Whether the signed-in user is a guest. False when signed out. */
export function currentUserIsGuest(): boolean {
  return getAuthClient().currentUser?.isAnonymous ?? false;
}

/** The email or Google account already has an account of its own. */
export class AccountExistsError extends Error {
  constructor(
    readonly method: 'google' | 'password',
    /** Google only: signs in to the existing account with no second popup. */
    readonly signInExisting?: () => Promise<void>,
  ) {
    super('an account already exists for this credential');
    this.name = 'AccountExistsError';
  }
}

const inUse = (error: unknown) => {
  const code = (error as AuthError | null)?.code;
  return (
    code === 'auth/email-already-in-use' ||
    code === 'auth/credential-already-in-use'
  );
};

function currentGuest() {
  const user = getAuthClient().currentUser;
  if (!user?.isAnonymous) throw new Error('not a guest');
  return user;
}

/** Link Google to the guest; the refreshed token is served as an account. */
export async function linkWithGoogle(): Promise<void> {
  const user = currentGuest();
  try {
    await linkWithPopup(user, new GoogleAuthProvider());
  } catch (error) {
    if (!inUse(error)) throw error;
    const credential = GoogleAuthProvider.credentialFromError(
      error as AuthError,
    );
    throw new AccountExistsError(
      'google',
      credential
        ? async () => {
            await signInWithCredential(getAuthClient(), credential);
          }
        : undefined,
    );
  }
  await user.getIdToken(true);
}

/** Link an email and password to the guest, then send the verification link. */
export async function linkWithEmail(
  email: string,
  password: string,
): Promise<void> {
  const user = currentGuest();
  try {
    await linkWithCredential(
      user,
      EmailAuthProvider.credential(email, password),
    );
  } catch (error) {
    if (inUse(error)) throw new AccountExistsError('password');
    throw error;
  }
  await sendEmailVerification(user).catch(() => undefined);
  await user.getIdToken(true);
}

/** The guest's own ID token — read BEFORE signing in to another account. */
export async function guestToken(): Promise<string | null> {
  return getAuthClient().currentUser?.isAnonymous ? getIdToken() : null;
}

/**
 * Move the guest's documents into the account now signed in. The guest's own
 * ID token is the proof of possession; the server deletes the guest after.
 */
export async function claimGuest(token: string): Promise<void> {
  await jsonRequest('/guest/claim', { guest_token: token });
}
