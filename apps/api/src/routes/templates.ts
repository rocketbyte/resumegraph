import { Hono } from 'hono';
import { resolveTemplates } from '@cvgs/core';
import type { RunsDeps } from '../composition.js';

/**
 * `GET /templates` — the templates a candidate is offered.
 *
 * Not owner-scoped, and deliberately so: this describes the PRODUCT, not an
 * account. Every caller gets the same body, it contains no resume text and no
 * identifier, and the store it reads holds configuration rather than user data.
 *
 * Costs nothing and calls no model: the catalog is code and the configuration is
 * a handful of flags.
 */
export function templateRoutes(deps: RunsDeps): Hono {
  const r = new Hono();
  r.get('/templates', async (c) => {
    /*
     * Failure means "no overrides", never an error response.
     *
     * The Firestore adapter already swallows its own, but the guarantee belongs
     * here too: the editor must open whatever the configuration store does, and
     * a store is an injected interface — the next implementation of it should
     * not be able to take the screen down by rejecting.
     */
    const configs = await deps.templateConfigStore
      .list()
      .catch((err: unknown) => {
        console.warn('[templates] config unreadable, using the catalog:', err);
        return [];
      });
    return c.json({ templates: resolveTemplates(configs) });
  });
  return r;
}
