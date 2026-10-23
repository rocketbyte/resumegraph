import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  signInWithCustomToken,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth/web-extension';
import { AUTH_EMULATOR_URL, FIREBASE } from './config.js';
import { takeConnectToken } from './auth-handoff.js';

/**
 * The extension's own Firebase session (#141), through the SDK Firebase builds
 * for extensions: no remote code, persisted in the extension's storage and
 * refreshed on its own, so a candidate connects once rather than hourly.
 */
export interface Session {
  /** The signed-in candidate, after exchanging any token the app handed over. */
  current(): Promise<User | null>;
  idToken(): Promise<string | null>;
  signOut(): Promise<void>;
}

let auth: Auth | undefined;
function instance(): Auth {
  if (!auth) {
    auth = getAuth(initializeApp(FIREBASE));
    if (AUTH_EMULATOR_URL) {
      connectAuthEmulator(auth, AUTH_EMULATOR_URL, { disableWarnings: true });
    }
  }
  return auth;
}

export const firebaseSession: Session = {
  async current() {
    const a = instance();
    await a.authStateReady();
    const token = await takeConnectToken();
    if (token) await signInWithCustomToken(a, token);
    return a.currentUser;
  },
  async idToken() {
    return (await instance().currentUser?.getIdToken()) ?? null;
  },
  async signOut() {
    await signOut(instance());
  },
};
