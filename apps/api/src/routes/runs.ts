import { Hono } from 'hono';
import type { RunsDeps } from '../composition.js';
import { runContext } from './runs/context.js';
import { registerStartRoutes } from './runs/start.js';
import { registerTailorRoutes } from './runs/tailor.js';
import { registerReadRoutes } from './runs/read.js';
import { registerEditRoutes } from './runs/edit.js';

/**
 * The runs API routes, depending only on the injected interfaces.
 *
 * One router, registered in the order the routes always were: `/runs/blank`
 * and `/runs/import` before any `/runs/:id`, because a literal segment and a
 * parameter are the same shape to the router and the first registered wins.
 * Each module owns one concern (#156); `runs/context.ts` holds what they share.
 */
export function runsRoutes(deps: RunsDeps): Hono {
  const r = new Hono();
  const ctx = runContext(deps);
  registerStartRoutes(r, deps, ctx);
  registerTailorRoutes(r, deps, ctx);
  registerReadRoutes(r, deps, ctx);
  registerEditRoutes(r, deps, ctx);
  return r;
}
