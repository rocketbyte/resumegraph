import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { UnauthorizedError } from '@cvgs/core';
import { runsRoutes } from './routes/runs.js';
import { coverLetterRoutes } from './routes/cover-letters.js';
import { meRoutes } from './routes/me.js';
import { usageRoutes } from './routes/usage.js';
import { intakeRoutes } from './routes/intake.js';
import type { RunsDeps } from './composition.js';

/**
 * The CORS origin to serve.
 *
 * A wildcard is fine in dev (the SPA runs on a different port) but must never be
 * the default for a deployed API. Outside dev an unset `CVGS_CORS_ORIGIN` is a
 * misconfiguration: report it and serve no wildcard.
 *
 * This does NOT throw. `createApp` runs at module load, and Cloud Functions v2
 * loads the module during deploy-time function discovery — throwing here would
 * break the deploy itself. The failure surfaces as a browser CORS error with the
 * variable named in the logs. See `deploy-readiness`.
 */
function corsOrigin(): string {
  const configured = process.env['CVGS_CORS_ORIGIN'];
  if (configured) return configured;

  const dev =
    process.env['CVGS_STORE'] === 'memory' || process.env['CVGS_AUTH'] === 'dev';
  if (dev) return '*';

  console.error(
    '[cors] CVGS_CORS_ORIGIN is not set and this is not a dev environment. ' +
      'Refusing to serve a wildcard origin; browser requests from the SPA will ' +
      'fail until it is set (see apps/api/.env.deploy.example).',
  );
  return '';
}

/** Drop a trailing dot from an origin's host, e.g. `https://x.web.app.` → `https://x.web.app`. */
function stripTrailingDot(origin: string): string {
  return origin.replace(/\.(?=(:\d+)?$)/, '');
}

/**
 * Builds a Hono CORS `origin` matcher from the configured value.
 *
 * Uses a function matcher rather than a bare string so it can accept the
 * configured origin whether or not the browser sent a trailing-dot FQDN
 * (`https://host.web.app.`) — a legitimate way to reach the same site that an
 * exact string match rejects, producing a preflight failure with no
 * `Access-Control-Allow-Origin`. The reflected value echoes the request's exact
 * origin (dot and all), which is what the browser compares against.
 */
function corsMatcher(): (origin: string) => string {
  const configured = corsOrigin();
  if (configured === '*') return () => '*';
  if (!configured) return () => '';
  const target = stripTrailingDot(configured);
  return (reqOrigin) =>
    reqOrigin && stripTrailingDot(reqOrigin) === target ? reqOrigin : '';
}

/**
 * Builds the one Hono `app` from injected deps. Served three ways from this single
 * source: local `serve` (`main.ts`), the Firebase emulator, and the deployed
 * Cloud Functions v2 entry. Tests build it with fake deps.
 */
export function createApp(deps: RunsDeps): Hono {
  const app = new Hono();

  // Bearer-token auth means no cookies, so origin policy is about who may call
  // the API from a browser, not credential leakage.
  app.use(
    '*',
    cors({
      origin: corsMatcher(),
      allowHeaders: ['content-type', 'authorization', 'x-owner-id'],
    }),
  );

  app.get('/health', (c) => c.json({ status: 'ok', service: 'cvgs-api' }));
  app.route('/', meRoutes(deps));
  app.route('/', usageRoutes(deps));
  app.route('/', intakeRoutes(deps));
  app.route('/', runsRoutes(deps));
  app.route('/', coverLetterRoutes(deps));

  // Map thrown domain errors to HTTP status codes in one place.
  app.onError((err, c) => {
    if (err instanceof UnauthorizedError) {
      return c.json({ error: 'unauthorized' }, 401);
    }
    return c.json({ error: 'internal_error' }, 500);
  });

  return app;
}
