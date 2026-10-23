import type { Context } from 'hono';
import { UnauthorizedError } from '@resumegraph/core';
import { getAuthAdmin } from '../firebase.js';
import type {
  CallerIdentity,
  CustomTokenMinter,
  IdentityResolver,
  OwnerResolver,
} from '../auth.js';
import type { TokenVerifier } from '../routes/guest.js';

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
    let decoded;
    try {
      decoded = await getAuthAdmin().verifyIdToken(match[1]);
    } catch (error) {
      if (isTokenRejection(error)) throw new UnauthorizedError('invalid token');
      /*
       * Anything else — the signing keys could not be fetched on a cold
       * instance, the network blinked — is OUR failure, not the caller's. A 401
       * here makes the app sign a person out for a server fault; thrown as-is it
       * is reported and answered 5xx, and the person stays signed in.
       */
      throw error;
    }
    return {
      uid: decoded.uid,
      email: decoded.email,
      auth_time: decoded.auth_time,
      email_verified: decoded.email_verified,
      sign_in_provider: decoded.firebase.sign_in_provider,
    };
  };
}

/** The token itself was refused (expired, malformed, revoked, wrong project). */
function isTokenRejection(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && code.startsWith('auth/');
}

/** The same verification, for routes that only need the owner id. */
/**
 * Custom tokens, signed by the runtime's own service account. Signing needs
 * `iam.serviceAccounts.signBlob` — the account must hold Service Account Token
 * Creator on itself — and a refusal is thrown as-is, so it is reported.
 */
export function createFirebaseCustomTokenMinter(): CustomTokenMinter {
  return (uid) => getAuthAdmin().createCustomToken(uid);
}

export function createFirebaseOwnerResolver(): OwnerResolver {
  const identity = createFirebaseIdentityResolver();
  return async (c: Context): Promise<string> => (await identity(c)).uid;
}

/**
 * Verifies an ID token presented in a request BODY — a guest's, at claim time
 * (#117). Revocation is checked, so a guest already claimed or deleted cannot
 * be presented again.
 */
export function createFirebaseTokenVerifier(): TokenVerifier {
  return async (token) => {
    const decoded = await getAuthAdmin().verifyIdToken(token, true);
    return {
      uid: decoded.uid,
      sign_in_provider: decoded.firebase.sign_in_provider,
      iat: decoded.iat,
    };
  };
}
