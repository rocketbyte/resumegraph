import { Hono } from 'hono';
import type { RunsDeps } from '../composition.js';

/** `GET /usage` — the caller's plan + remaining quota for the current period. */
export function usageRoutes(deps: RunsDeps): Hono {
  const r = new Hono();
  r.get('/usage', async (c) => {
    const uid = await deps.owner(c);
    return c.json(await deps.usageView(uid));
  });
  return r;
}
