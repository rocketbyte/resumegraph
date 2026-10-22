import { Hono } from 'hono';
import {
  UpdateProfileRequestSchema,
  type UserProfile,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';

/** `GET`/`PATCH /me` — the caller's profile, created on first access (owner-scoped). */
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

  /*
   * PATCH /me — the caller's display names and app language, and only those. The schema is
   * strict, so an attempt to set `uid`, `email`, or `created_at` is a 400 rather
   * than a silently ignored field: a client that asked for something it did not
   * get should hear about it.
   */
  r.patch('/me', async (c) => {
    const { uid, email } = await deps.identity(c);
    const parsed = UpdateProfileRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    const existing = await deps.profileStore.get(uid);
    const base: UserProfile = existing ?? {
      uid,
      email,
      created_at: new Date().toISOString(),
    };

    // An empty string means "clear this name" — store the absence, not `''`.
    const next: UserProfile = { ...base };
    for (const field of ['first_name', 'last_name'] as const) {
      const value = parsed.data[field];
      if (value === undefined) continue;
      if (value === '') delete next[field];
      else next[field] = value;
    }
    // The app language: absent leaves it as it was, like every field here.
    if (parsed.data.locale !== undefined) next.locale = parsed.data.locale;
    const goal = parsed.data.weekly_application_goal;
    if (goal === null) delete next.weekly_application_goal;
    else if (goal !== undefined) next.weekly_application_goal = goal;

    return c.json(await deps.profileStore.upsert(next));
  });

  return r;
}
