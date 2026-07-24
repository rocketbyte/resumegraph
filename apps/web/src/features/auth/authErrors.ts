/*
 * Maps opaque Firebase Auth error codes to clear, retryable messages.
 * Kept in one place so messaging stays consistent and testable.
 */

const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'That email address doesn’t look right.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/user-not-found': 'Incorrect email or password.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/email-already-in-use':
    'An account already exists for this email. Try signing in instead.',
  'auth/weak-password': 'Choose a stronger password (at least 6 characters).',
  'auth/missing-password': 'Enter your password.',
  'auth/too-many-requests':
    'Too many attempts. Please wait a moment and try again.',
  'auth/network-request-failed':
    'Network error. Check your connection and try again.',
  'auth/popup-closed-by-user': 'The sign-in window was closed before finishing.',
  'auth/popup-blocked':
    'Your browser blocked the sign-in window. Allow pop-ups and try again.',
  'auth/cancelled-popup-request': 'The sign-in window was closed before finishing.',
};

const FALLBACK = 'Something went wrong. Please try again.';

/** Extract a `code` from an unknown thrown value, if present. */
function codeOf(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

/** Friendly, user-facing message for an auth error (never leaks raw codes). */
export function authErrorMessage(err: unknown): string {
  const code = codeOf(err);
  return (code && MESSAGES[code]) || FALLBACK;
}

/** True when the error means the email is already registered (offer sign-in). */
export function isEmailAlreadyInUse(err: unknown): boolean {
  return codeOf(err) === 'auth/email-already-in-use';
}
