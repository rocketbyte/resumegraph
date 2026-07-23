import { Hono } from 'hono';
import { runsRoutes } from './routes/runs.js';
import type { RunsDeps } from './composition.js';

/**
 * Builds the one Hono `app` from injected deps. Served three ways from this single
 * source: local `serve` (`main.ts`), the Firebase emulator, and the deployed
 * Cloud Functions v2 entry. Tests build it with fake deps.
 */
export function createApp(deps: RunsDeps): Hono {
  const app = new Hono();
  app.get('/health', (c) => c.json({ status: 'ok', service: 'cvgs-api' }));
  app.route('/', runsRoutes(deps));
  return app;
}
