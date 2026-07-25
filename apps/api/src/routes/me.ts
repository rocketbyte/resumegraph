import { Hono } from 'hono';
import type { UserProfile } from '@cvgs/core';
import type { RunsDeps } from '../composition.js';

/** `GET /me` — the caller's profile, created on first access (owner-scoped). */
export function meRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  r.get('/me', async (c) => {
    const { uid, email } = await deps.identity(c);
    const existing = await deps.profileStore.get(uid);

    if (!existing) {
      return c.json(
        await deps.profileStore.upsert({
          uid,
          email,
          created_at: new Date().toISOString(),
        }),
      );
    }

    /*
     * Backfill on read: profiles written before the email was captured, and
     * accounts whose address changed at the provider, would otherwise show as
     * an anonymous account forever. `created_at` is preserved.
     */
    const profile: UserProfile =
      email && existing.email !== email
        ? await deps.profileStore.upsert({ ...existing, email })
        : existing;
    return c.json(profile);
  });

  return r;
}
