import { Hono } from 'hono';
import {
  RECENT_SIGN_IN_SECONDS,
  ReauthenticationRequiredError,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';

/**
 * The owner's rights over their own data (`account-deletion`,
 * `personal-data-export`, #28): a copy of everything, and deleting everything.
 */
export function accountRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  /*
   * GET /me/export — produced on request and streamed, never stored: a stored
   * copy would be one more place the whole account lives, to secure and expire.
   */
  r.get('/me/export', async (c) => {
    const owner = await deps.owner(c);
    await deps.rateLimit(owner, 'data_export');
    const document = await deps.personalDataExport(owner);
    const day = document.generated_at.slice(0, 10);
    c.header(
      'Content-Disposition',
      `attachment; filename="resumegraph-data-${day}.json"`,
    );
    c.header('Cache-Control', 'no-store');
    return c.json(document);
  });

  /*
   * DELETE /me — final. The sign-in must be recent: a session left open on a
   * shared machine must not be one request away from erasing somebody's career
   * record. `scheduled` still means accepted — the identity is already disabled
   * and the server finishes the rest.
   */
  r.delete('/me', async (c) => {
    const { uid, auth_time } = await deps.identity(c);
    const age = Math.floor(Date.now() / 1000) - (auth_time ?? 0);
    if (age > RECENT_SIGN_IN_SECONDS) throw new ReauthenticationRequiredError();
    const result = await deps.accountDeletion.request(uid);
    return c.json(result, result.status === 'erased' ? 200 : 202);
  });

  return r;
}
