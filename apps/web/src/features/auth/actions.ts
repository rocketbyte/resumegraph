import {
  createAccount,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../../auth.js';
import { track } from '../../analytics.js';

/**
 * The auth operations the entry surface needs, injectable so forms are tested
 * without touching Firebase (mirrors the `AuthControls` pattern in app.tsx).
 */
export interface AuthActions {
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  createAccount: (email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
}

/*
 * The real actions, and the one place a sign-up is counted (`analytics.ts`):
 * here, around the Firebase helpers, so `auth.ts` stays free of side effects.
 */
export const realAuthActions: AuthActions = {
  signInWithGoogle: async () => {
    if (await signInWithGoogle()) track('signed-up');
  },
  signInWithEmail,
  createAccount: async (email, password) => {
    await createAccount(email, password);
    track('signed-up');
  },
  sendPasswordReset,
};
