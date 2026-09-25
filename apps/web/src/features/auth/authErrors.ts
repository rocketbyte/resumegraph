import { m } from '../../i18n/index.js';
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

const MESSAGES: Record<string, () => string> = {
  'auth/invalid-email': m.auth_err_invalid_email,
  'auth/user-disabled': m.auth_err_disabled,
  'auth/user-not-found': m.auth_err_mismatch,
  'auth/wrong-password': m.auth_err_mismatch,
  'auth/invalid-credential': m.auth_err_mismatch,
  'auth/email-already-in-use': m.auth_err_in_use,
  'auth/weak-password': m.auth_err_weak_password,
  'auth/missing-password': m.auth_err_missing_password,
  'auth/too-many-requests': m.auth_err_too_many,
  'auth/network-request-failed': m.auth_err_network,
  'auth/popup-closed-by-user': m.auth_err_popup_closed,
  'auth/popup-blocked': m.auth_err_popup_blocked,
  'auth/cancelled-popup-request': m.auth_err_popup_closed,
};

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
  const message = code ? MESSAGES[code] : undefined;
  return message ? message() : m.auth_err_fallback();
}

/** True when the error means the email is already registered (offer sign-in). */
export function isEmailAlreadyInUse(err: unknown): boolean {
  return codeOf(err) === 'auth/email-already-in-use';
}
