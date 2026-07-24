import {
  createAccount,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../../auth.js';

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

export const realAuthActions: AuthActions = {
  signInWithGoogle,
  signInWithEmail,
  createAccount,
  sendPasswordReset,
};
