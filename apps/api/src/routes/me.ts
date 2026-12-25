import { Hono } from 'hono';
import {
  GET_STARTED_STEPS,
  UpdateProfileRequestSchema,
  type GetStartedStepId,
  type GetStartedView,
  type UserProfile,
} from '@resumegraph/core';
import type { ApiDeps } from '../composition.js';
import { invalidRequest, readBody } from './http.js';

/** `GET`/`PATCH /me` — the caller's profile, created on first access (owner-scoped). */
export function meRoutes(deps: ApiDeps): Hono {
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
   * PATCH /me — the caller's display names, app language, time zone and weekly
   * goal, and only those. The schema is
   * strict, so an attempt to set `uid`, `email`, or `created_at` is a 400 rather
   * than a silently ignored field: a client that asked for something it did not
   * get should hear about it.
   */
  r.patch('/me', async (c) => {
    const { uid, email } = await deps.identity(c);
    const parsed = await readBody(c, UpdateProfileRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);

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
    if (parsed.data.time_zone !== undefined) {
      next.time_zone = parsed.data.time_zone;
    }
    const goal = parsed.data.weekly_application_goal;
    if (goal === null) delete next.weekly_application_goal;
    else if (goal !== undefined) next.weekly_application_goal = goal;

    return c.json(await deps.profileStore.upsert(next));
  });

  /*
   * GET /me/get-started — the Get started checklist (#170). Each step is read
   * from the record that proves it, never from a counter that resets (the
   * monthly allowance, active applications), so a tick is always true. Once
   * the checklist has closed, only the profile is read. A store failure throws
   * to `onError`: the card hides rather than showing a guess.
   */
  r.get('/me/get-started', async (c) => {
    const { uid } = await deps.identity(c);
    const profile = await deps.profileStore.get(uid);
    if (profile?.get_started_closed_at) {
      return c.json({ closed: true } satisfies GetStartedView);
    }

    const [career, runs, open, archived, results] = await Promise.all([
      deps.careerProfileStore.get(uid),
      deps.runStore.listPageByOwner(uid, { limit: 1 }),
      deps.applicationStore.list(uid, { archived: false, limit: 1 }),
      deps.applicationStore.list(uid, { archived: true, limit: 1 }),
      deps.assessmentResultStore.listByOwner(uid),
    ]);
    const done: Record<GetStartedStepId, boolean> = {
      profile: career !== null,
      resume: runs.items.length > 0,
      application: open.items.length > 0 || archived.items.length > 0,
      assessment: results.length > 0,
    };

    // Finishing closes it for good, so the next load costs one read. This
    // read alone says `completed`, so the card can mark the moment once.
    if (GET_STARTED_STEPS.every((id) => done[id])) {
      await closeGetStarted(deps, uid, profile);
      return c.json({ closed: true, completed: true } satisfies GetStartedView);
    }
    return c.json({
      closed: false,
      steps: GET_STARTED_STEPS.map((id) => ({ id, done: done[id] })),
    } satisfies GetStartedView);
  });

  /*
   * POST /me/get-started/close — the owner closes the checklist. A second call
   * keeps the first time. `get_started_closed_at` is not writable through
   * `PATCH /me`, whose schema is strict.
   */
  r.post('/me/get-started/close', async (c) => {
    const { uid, email } = await deps.identity(c);
    const profile = await deps.profileStore.get(uid);
    return c.json(await closeGetStarted(deps, uid, profile, email));
  });

  return r;
}

/** Record when the checklist closed, keeping an earlier time if there is one. */
async function closeGetStarted(
  deps: ApiDeps,
  uid: string,
  existing: UserProfile | null,
  email?: string,
): Promise<UserProfile> {
  if (existing?.get_started_closed_at) return existing;
  const now = new Date().toISOString();
  const base: UserProfile = existing ?? { uid, email, created_at: now };
  return deps.profileStore.upsert({ ...base, get_started_closed_at: now });
}
