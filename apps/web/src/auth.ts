import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  getAdditionalUserInfo,
  signOut as firebaseSignOut,
  type Auth,
} from 'firebase/auth';

/**
 * Thin, UI-free Firebase Auth client helper. `web-tailoring-flow` (#10) wires
 * these into the screen. Emulator-aware in dev so the whole loop stays local.
 * The ID token is attached to API calls as `Authorization: Bearer <token>`.
 */
let auth: Auth | undefined;

function firebaseConfig() {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    /* Not needed to sign in; App Check addresses the app by it. */
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
}

export function getAuthClient(): Auth {
  if (auth) return auth;
  const app: FirebaseApp = initializeApp(firebaseConfig());
  auth = getAuth(app);
  const emulatorUrl = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL;
  if (emulatorUrl) {
    connectAuthEmulator(auth, emulatorUrl, { disableWarnings: true });
  }
  return auth;
}

/**
 * Google popup sign-in. Resolves whether it created the account, so a caller
 * can tell a sign-up from a sign-in without asking Firebase again.
 */
export async function signIn(): Promise<boolean> {
  const result = await signInWithPopup(
    getAuthClient(),
    new GoogleAuthProvider(),
  );
  return getAdditionalUserInfo(result)?.isNewUser ?? false;
}

/** Alias for the Google popup sign-in, for call sites that want the explicit name. */
export const signInWithGoogle = signIn;

/** Email/password sign-in. Yields a Firebase session (ID token) on success. */
export async function signInWithEmail(
  email: string,
  password: string,
): Promise<void> {
  await signInWithEmailAndPassword(getAuthClient(), email, password);
}

/**
 * Create an account with email/password. Signs the new user in on success, and
 * sends the address its verification link — best effort: an account whose email
 * could not be sent can ask again from the banner (`production-capacity`, #98).
 */
export async function createAccount(
  email: string,
  password: string,
): Promise<void> {
  const { user } = await createUserWithEmailAndPassword(
    getAuthClient(),
    email,
    password,
  );
  await sendEmailVerification(user).catch(() => undefined);
}

/** A password account whose address is not verified yet. */
export function emailVerificationPending(): boolean {
  try {
    const user = getAuthClient().currentUser;
    return Boolean(
      user &&
      !user.emailVerified &&
      user.providerData.some((p) => p.providerId === 'password'),
    );
  } catch {
    return false;
  }
}

/** Send the verification link again. */
export async function resendVerification(): Promise<void> {
  const user = getAuthClient().currentUser;
  if (user) await sendEmailVerification(user);
}

/**
 * Whether the address is verified now. Reloads the user and forces a fresh ID
 * token, because the API reads `email_verified` from the token, and the one in
 * hand was issued before the link was opened.
 */
export async function recheckVerification(): Promise<boolean> {
  const user = getAuthClient().currentUser;
  if (!user) return false;
  await user.reload();
  if (!user.emailVerified) return false;
  await user.getIdToken(true);
  return true;
}

/** Send a password-reset email. Does not reveal whether the address exists. */
export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getAuthClient(), email);
}

/** How the signed-in user proves who they are — what re-authentication asks for. */
export type SignInMethod = 'google' | 'password';

/** The signed-in user's sign-in method, or null when signed out. */
export function currentSignInMethod(): SignInMethod | null {
  try {
    const user = getAuthClient().currentUser;
    if (!user) return null;
    return user.providerData.some((p) => p.providerId === 'google.com')
      ? 'google'
      : 'password';
  } catch {
    return null;
  }
}

/**
 * Prove it is still the account's owner, immediately before an irreversible
 * action: the Google popup again, or the password. The fresh token is what the
 * server checks (`auth_time`), so it is fetched here rather than left to expire
 * into use.
 */
export async function reauthenticate(password?: string): Promise<void> {
  const user = getAuthClient().currentUser;
  if (!user) throw new ReauthenticationFailedError();
  try {
    if (currentSignInMethod() === 'google') {
      await reauthenticateWithPopup(user, new GoogleAuthProvider());
    } else {
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email ?? '', password ?? ''),
      );
    }
  } catch {
    // A wrong password and a closed popup mean the same thing here: not confirmed.
    throw new ReauthenticationFailedError();
  }
  await user.getIdToken(true);
}

/** The person could not confirm it was them (wrong password, popup closed). */
export class ReauthenticationFailedError extends Error {
  constructor() {
    super('reauthentication failed');
    this.name = 'ReauthenticationFailedError';
  }
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(getAuthClient());
}

/**
 * The signed-in user's email as the local Firebase session knows it, or
 * `undefined` when signed out (or when the SDK cannot initialize — a bad config
 * throws synchronously). Display only: it says who is signed in on this device,
 * and is never sent to the API as an identity claim.
 */
export function currentUserEmail(): string | undefined {
  try {
    return getAuthClient().currentUser?.email ?? undefined;
  } catch {
    return undefined;
  }
}

/** Current user's ID token, or null if signed out. */
export async function getIdToken(): Promise<string | null> {
  const user = getAuthClient().currentUser;
  return user ? user.getIdToken() : null;
}

/**
 * Subscribe to sign-in/sign-out transitions. UI-free: reports a boolean so the
 * app reacts to auth state without importing the Firebase SDK itself. Returns an
 * unsubscribe function. Fires once immediately with the current state.
 */
export function onAuthChange(cb: (signedIn: boolean) => void): () => void {
  return onAuthStateChanged(getAuthClient(), (user) => cb(user !== null));
}
