import type { IdentityDirectory } from '@cvgs/core';
import { getAuthAdmin } from '../firebase.js';

/** A retried deletion finds the identity already gone; that is success. */
function unlessGone(error: unknown): void {
  if ((error as { code?: unknown } | null)?.code === 'auth/user-not-found') {
    return;
  }
  throw error;
}

/**
 * `IdentityDirectory` over the Firebase Auth Admin SDK.
 *
 * `suspend` revokes refresh tokens and disables the user: no device can obtain
 * a new ID token and the person cannot sign back in while their data is being
 * erased. ID tokens already issued stay valid for up to an hour — which is why
 * account deletion makes a final pass after that hour (`account-deletion`, #28).
 */
export function createFirebaseIdentityDirectory(): IdentityDirectory {
  return {
    async suspend(uid) {
      try {
        await getAuthAdmin().revokeRefreshTokens(uid);
        await getAuthAdmin().updateUser(uid, { disabled: true });
      } catch (error) {
        unlessGone(error);
      }
    },
    async remove(uid) {
      try {
        await getAuthAdmin().deleteUser(uid);
      } catch (error) {
        unlessGone(error);
      }
    },
  };
}
