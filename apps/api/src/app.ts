import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { UnauthorizedError } from '@cvgs/core';
import { runsRoutes } from './routes/runs.js';
import { meRoutes } from './routes/me.js';
import { usageRoutes } from './routes/usage.js';
import { intakeRoutes } from './routes/intake.js';
import type { RunsDeps } from './composition.js';

/**
 * Builds the one Hono `app` from injected deps. Served three ways from this single
 * source: local `serve` (`main.ts`), the Firebase emulator, and the deployed
 * Cloud Functions v2 entry. Tests build it with fake deps.
 */
export function createApp(deps: RunsDeps): Hono {
  const app = new Hono();

  // Allow the SPA (different origin/port in dev) to call the API. Bearer-token
  // auth means no cookies, so a permissive origin is safe; lock it down via env.
  app.use(
    '*',
    cors({
      origin: process.env['CVGS_CORS_ORIGIN'] ?? '*',
      allowHeaders: ['content-type', 'authorization', 'x-owner-id'],
    }),
  );

  app.get('/health', (c) => c.json({ status: 'ok', service: 'cvgs-api' }));
  app.route('/', meRoutes(deps));
  app.route('/', usageRoutes(deps));
  app.route('/', intakeRoutes(deps));
  app.route('/', runsRoutes(deps));

  // Map thrown domain errors to HTTP status codes in one place.
  app.onError((err, c) => {
    if (err instanceof UnauthorizedError) {
      return c.json({ error: 'unauthorized' }, 401);
    }
    return c.json({ error: 'internal_error' }, 500);
  });

  return app;
}
