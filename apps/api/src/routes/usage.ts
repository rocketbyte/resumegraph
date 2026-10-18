import { Hono } from 'hono';
import { GUEST_LIMITS } from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';
import { callerIsGuest } from '../auth.js';
import { guestMayStartBlank } from '../metering/guest-limit.js';

/** `GET /usage` — the caller's plan + remaining quota for the current period. */
export function usageRoutes(deps: RunsDeps): Hono {
  const r = new Hono();
  r.get('/usage', async (c) => {
    const uid = await deps.owner(c);
    const view = await deps.usageView(uid);
    if (!callerIsGuest(c)) return c.json(view);
    // A guest is told what they may still do, never how much (#117).
    return c.json({
      ...view,
      guest: {
        tailor: view.used < GUEST_LIMITS.tailored_resumes,
        blank: await guestMayStartBlank(deps.runStore, uid),
      },
    });
  });
  return r;
}
