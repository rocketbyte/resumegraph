import { Hono } from 'hono';
import {
  AccountRequiredError,
  type ExtensionTokenResponse,
} from '@resumegraph/core';
import { callerIsGuest } from '../auth.js';
import type { RunsDeps } from '../composition.js';

/**
 * `POST /auth/extension-token` — a Firebase custom token for the verified
 * caller, which the browser extension signs in with (#141).
 *
 * The token IS the account for an hour, so it is minted only for the uid the
 * ID token proved, never for one the request names; refused to a guest, whose
 * anonymous session is not an account to connect; rate limited, because a
 * stolen session should not become a stream of tokens; and never cached. A
 * failure to mint — typically the runtime lacking Token Creator — is thrown, so
 * `onError` reports it and answers 5xx.
 */
export function extensionRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  r.post('/auth/extension-token', async (c) => {
    const { uid, sign_in_provider } = await deps.identity(c);
    if (callerIsGuest(c) || sign_in_provider === 'anonymous') {
      throw new AccountRequiredError();
    }
    await deps.rateLimit(uid, 'extension_token');
    const body: ExtensionTokenResponse = {
      token: await deps.mintCustomToken(uid),
    };
    c.header('Cache-Control', 'no-store');
    return c.json(body);
  });

  return r;
}
