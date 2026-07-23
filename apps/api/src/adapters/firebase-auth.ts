import type { Context } from 'hono';
import { UnauthorizedError } from '@cvgs/core';
import { getAuthAdmin } from '../firebase.js';
import type { OwnerResolver } from '../auth.js';

/**
 * `OwnerResolver` that verifies a Firebase ID token from
 * `Authorization: Bearer <token>` and returns the `uid`. Missing/invalid tokens
 * throw `UnauthorizedError` (mapped to 401 by the app's `onError`). The Admin SDK
 * auto-targets the Auth emulator by env, so this verifies emulated users offline.
 */
export function createFirebaseOwnerResolver(): OwnerResolver {
  return async (c: Context): Promise<string> => {
    const header = c.req.header('authorization') ?? '';
    const match = /^Bearer (.+)$/i.exec(header);
    if (!match) throw new UnauthorizedError('missing bearer token');
    try {
      const decoded = await getAuthAdmin().verifyIdToken(match[1]);
      return decoded.uid;
    } catch {
      throw new UnauthorizedError('invalid token');
    }
  };
}
