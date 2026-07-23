import { Hono } from 'hono';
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
