import { Hono } from 'hono';
import type { UserProfile } from '@cvgs/core';
import type { RunsDeps } from '../composition.js';

/** `GET /me` — the caller's profile, created on first access (owner-scoped). */
export function meRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  r.get('/me', async (c) => {
    const uid = await deps.owner(c);
    const existing = await deps.profileStore.get(uid);
    const profile: UserProfile =
      existing ??
      (await deps.profileStore.upsert({
        uid,
        created_at: new Date().toISOString(),
      }));
    return c.json(profile);
  });

  return r;
}
