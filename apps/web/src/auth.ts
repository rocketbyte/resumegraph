import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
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

export async function signIn(): Promise<void> {
  await signInWithPopup(getAuthClient(), new GoogleAuthProvider());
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

/** Create an account with email/password. Signs the new user in on success. */
export async function createAccount(
  email: string,
  password: string,
): Promise<void> {
  await createUserWithEmailAndPassword(getAuthClient(), email, password);
}

/** Send a password-reset email. Does not reveal whether the address exists. */
export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getAuthClient(), email);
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
