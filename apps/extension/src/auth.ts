import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  signInWithCustomToken,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth/web-extension';
import { config } from './config.js';
import { takeConnectToken } from './auth-handoff.js';

/**
 * The extension's own Firebase session, through the SDK Firebase builds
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
    auth = getAuth(initializeApp(config.firebase));
    if (config.authEmulatorUrl) {
      connectAuthEmulator(auth, config.authEmulatorUrl, {
        disableWarnings: true,
      });
    }
  }
  return auth;
}

const SESSION_GONE = new Set([
  'auth/user-token-expired',
  'auth/user-not-found',
  'auth/user-disabled',
  'auth/invalid-user-token',
  'auth/invalid-refresh-token',
]);

export const firebaseSession: Session = {
  async current() {
    const a = instance();
    await a.authStateReady();
    const token = await takeConnectToken();
    if (token) await signInWithCustomToken(a, token);
    return a.currentUser;
  },
  async idToken() {
    const a = instance();
    try {
      return (await a.currentUser?.getIdToken()) ?? null;
    } catch (error) {
      /* A session that can no longer be refreshed (account deleted or
         disabled, token revoked or expired) is a signed-out one: drop it so
         the candidate is asked to connect again, not shown a failure. */
      if (SESSION_GONE.has((error as { code?: string }).code ?? '')) {
        await signOut(a).catch(() => undefined);
        return null;
      }
      throw error;
    }
  },
  async signOut() {
    await signOut(instance());
  },
};
