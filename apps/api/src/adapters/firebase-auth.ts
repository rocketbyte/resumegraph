import type { Context } from 'hono';
import { UnauthorizedError } from '@cvgs/core';
import { getAuthAdmin } from '../firebase.js';
import type {
  CallerIdentity,
  IdentityResolver,
  OwnerResolver,
} from '../auth.js';

/**
 * `IdentityResolver` that verifies a Firebase ID token from
 * `Authorization: Bearer <token>`. Missing/invalid tokens throw
 * `UnauthorizedError` (mapped to 401 by the app's `onError`). The Admin SDK
 * auto-targets the Auth emulator by env, so this verifies emulated users offline.
 *
 * The email comes from the verified token, never from a client-supplied field.
 */
export function createFirebaseIdentityResolver(): IdentityResolver {
  return async (c: Context): Promise<CallerIdentity> => {
    const header = c.req.header('authorization') ?? '';
    const match = /^Bearer (.+)$/i.exec(header);
    if (!match) throw new UnauthorizedError('missing bearer token');
    try {
      const decoded = await getAuthAdmin().verifyIdToken(match[1]);
      return {
        uid: decoded.uid,
        email: decoded.email,
        auth_time: decoded.auth_time,
        email_verified: decoded.email_verified,
        sign_in_provider: decoded.firebase.sign_in_provider,
      };
    } catch {
      throw new UnauthorizedError('invalid token');
    }
  };
}

/** The same verification, for routes that only need the owner id. */
export function createFirebaseOwnerResolver(): OwnerResolver {
  const identity = createFirebaseIdentityResolver();
  return async (c: Context): Promise<string> => (await identity(c)).uid;
}
