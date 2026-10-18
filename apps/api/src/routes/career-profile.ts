import { Hono } from 'hono';
import { PutCareerProfileRequestSchema } from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';

/**
 * `GET`/`PUT`/`DELETE /career-profile` — the caller's accumulated career record
 * (`career-profile-core`, #39).
 *
 * Every route here is **unmetered** and makes **no model call**, for the same
 * reason `PUT /runs/:id/presentation` is: nothing on this path generates text.
 * The record is written by hand in this change; building one from a document is
 * `profile-ingestion` (#41), and that is where the spend and its allowance live.
 *
 * There is no id in any path and no listing. One record per account means an id
 * would be a second way to say `uid`, and a listing would be a way to ask for
 * someone else's — so owner scoping here is structural rather than checked.
 *
 * No span is opened. `CareerProfileStore` is already wrapped by the composition
 * root's decorator, which records the collection and the operation and never an
 * argument — so no resume text can reach telemetry through this route.
 */
export function careerProfileRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  /*
   * 404 rather than an empty record, deliberately. The surface has to tell
   * "never built one" from "built one and it says nothing" — the first offers to
   * create, the second offers to fill in — and an empty record returned for a
   * candidate who has never had one would render as a blank resume, which looks
   * exactly like data loss.
   */
  r.get('/career-profile', async (c) => {
    const owner = await deps.owner(c);
    const profile = await deps.careerProfileStore.get(owner);
    if (!profile) return c.json({ error: 'not_found' }, 404);
    return c.json(profile);
  });

  r.put('/career-profile', async (c) => {
    const owner = await deps.owner(c);
    const parsed = PutCareerProfileRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    /*
     * `owner_id` comes from the verified session, never from the body — the
     * request schema has no field for it, so there is nothing to ignore. The
     * store owns `version`, `created_at` and `updated_at` for the same reason.
     */
    const { base_version, ...record } = parsed.data;
    const result = await deps.careerProfileStore.put(
      { owner_id: owner, ...record },
      base_version,
    );

    if (!result.ok) {
      // The current version goes back so the client can re-read and retry
      // deliberately. The record itself does not: the caller is about to fetch
      // it, and a conflict response is not the place to ship resume text.
      return c.json(
        { error: 'conflict', current_version: result.current.version },
        409,
      );
    }
    return c.json(result.profile);
  });

  /*
   * Hard delete, and `204` whether or not a record existed — the response
   * discloses nothing about which it was, matching the reasoning already
   * recorded for the run routes.
   *
   * This exists so the owner can drop the record without dropping the account.
   * The career profile is the one collection in the product with no TTL by
   * design, so "until you delete it" has to mean something the owner can do.
   */
  r.delete('/career-profile', async (c) => {
    const owner = await deps.owner(c);
    await deps.careerProfileStore.remove(owner);
    return c.body(null, 204);
  });

  return r;
}
