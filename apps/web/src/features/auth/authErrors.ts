/*
 * Maps opaque Firebase Auth error codes to clear, retryable messages.
 * Kept in one place so messaging stays consistent and testable.
 *
 * TONE. This is the least friendly moment on the entry screen and the one that
 * matters most: someone in the middle of a job search has just been refused by
 * the thing that was going to help. So every message here does two jobs — say
 * plainly what happened, and name the way forward. A message that only reports
 * the failure leaves a person staring at a form with nothing to do next, which
 * is how a sign-up is abandoned.
 *
 * What it must NOT do is apologise its way through, blame the person, or say
 * "invalid". Nothing here is the reader's fault, and nothing here is a
 * dead end except the disabled account, which genuinely is one.
 *
 * The wrong-password and user-not-found messages stay IDENTICAL, deliberately:
 * a warmer, more specific message for one of them would disclose whether an
 * account exists for that address. Friendliness does not get to leak that.
 */

const MESSAGES: Record<string, string> = {
  'auth/invalid-email':
    'That doesn’t look like an email address — worth a second look.',
  'auth/user-disabled':
    'This account has been disabled, so there’s nothing to try again here.',
  'auth/user-not-found':
    'That email and password don’t match. Have another go, or use Forgot password to reset it.',
  'auth/wrong-password':
    'That email and password don’t match. Have another go, or use Forgot password to reset it.',
  'auth/invalid-credential':
    'That email and password don’t match. Have another go, or use Forgot password to reset it.',
  'auth/email-already-in-use':
    'You already have an account with this email — sign in instead and you’re straight in.',
  'auth/weak-password':
    'That password is a little short. Six characters or more and you’re set.',
  'auth/missing-password': 'Add your password and you’re good to go.',
  'auth/too-many-requests':
    'That’s a few tries in quick succession, so sign-in is paused for a short while. Try again in a few minutes.',
  'auth/network-request-failed':
    'We couldn’t reach the network just then. Check your connection and try again — nothing was lost.',
  'auth/popup-closed-by-user':
    'The Google window closed before it finished. Nothing was lost — try again, or use your email instead.',
  'auth/popup-blocked':
    'Your browser blocked the Google window. Allow pop-ups for this site, or use your email instead.',
  'auth/cancelled-popup-request':
    'The Google window closed before it finished. Nothing was lost — try again, or use your email instead.',
};

const FALLBACK =
  'Something went wrong there. Nothing was lost — please try again.';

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
