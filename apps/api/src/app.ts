import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { sentry } from '@sentry/hono/node';
import {
  DomainError,
  PaymentDeclinedError,
  PaymentUnavailableError,
  UnauthorizedError,
} from '@cvgs/core';
import { Sentry } from './telemetry.js';
import { runsRoutes } from './routes/runs.js';
import { exportRoutes } from './routes/export.js';
import { coverLetterRoutes } from './routes/cover-letters.js';
import { meRoutes } from './routes/me.js';
import { careerProfileRoutes } from './routes/career-profile.js';
import { profileSourceRoutes } from './routes/profile-sources.js';
import { templateRoutes } from './routes/templates.js';
import { usageRoutes } from './routes/usage.js';
import { intakeRoutes } from './routes/intake.js';
import { billingRoutes } from './routes/billing.js';
import { paymentsWebhookRoutes } from './routes/payments-webhook.js';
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
function corsOrigins(): string[] | '*' {
  /*
   * Comma-separated so one plain string still carries the policy through
   * `.env.deploy`, Cloud Functions config, and a GitHub Actions variable. The
   * app is reachable at more than one origin — a custom domain and the Hosting
   * site — and pinning one of them silently breaks the others.
   */
  const configured = (process.env['CVGS_CORS_ORIGIN'] ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (configured.length > 0) return configured;

  const dev =
    process.env['CVGS_STORE'] === 'memory' ||
    process.env['CVGS_AUTH'] === 'dev';
  if (dev) return '*';

  console.error(
    '[cors] CVGS_CORS_ORIGIN is not set and this is not a dev environment. ' +
      'Refusing to serve a wildcard origin; browser requests from the SPA will ' +
      'fail until it is set (see apps/api/.env.deploy.example).',
  );
  return [];
}

/** Drop a trailing dot from an origin's host, e.g. `https://x.web.app.` → `https://x.web.app`. */
function stripTrailingDot(origin: string): string {
  return origin.replace(/\.(?=(:\d+)?$)/, '');
}

/**
 * Matches the Firebase Hosting **preview channels** of the configured site, or
 * null when the configured origin is not a Hosting host.
 *
 * A channel deploy is served from `https://<site>--<channel>-<hash>.web.app`.
 * The hash is minted per deploy, so a preview origin cannot be known ahead of
 * time and cannot be listed in `CVGS_CORS_ORIGIN` — it has to be derived from
 * the configured origin instead. `--` is reserved by Hosting as the channel
 * separator, so this widens the policy to other deploys of THIS site and
 * nothing else: a different site (`other--x.web.app`) and a lookalike suffix
 * (`site--x.web.app.evil.example`) both fail the anchored match.
 *
 * The widening only applies when `CVGS_CORS_ORIGIN` is itself a `web.app` /
 * `firebaseapp.com` host. Point it at a custom domain and previews get no
 * access — deliberately, since the channel host is then unrelated to it.
 */
function previewChannelMatcher(configured: string): RegExp | null {
  const hosting = /^https:\/\/([a-z0-9-]+)\.(web\.app|firebaseapp\.com)$/.exec(
    configured,
  );
  if (!hosting) return null;
  const [, site, apex] = hosting;
  return new RegExp(
    `^https://${site}--[a-z0-9-]+\\.${apex.replaceAll('.', '\\.')}$`,
  );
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
 *
 * Preview-channel origins of the same site are accepted too, so the PR preview
 * built by CI can reach the API. Note what that implies: a preview is UI code
 * from an unmerged branch talking to the **deployed** API and its real data.
 * The widening is derived from **every** Hosting-style entry, so adding a custom
 * primary domain to the list does not withdraw the previews' access.
 */
function corsMatcher(): (origin: string) => string {
  const configured = corsOrigins();
  if (configured === '*') return () => '*';
  if (configured.length === 0) return () => '';
  const targets = configured.map(stripTrailingDot);
  const previews = targets
    .map(previewChannelMatcher)
    .filter((p): p is RegExp => p !== null);
  return (reqOrigin) => {
    if (!reqOrigin) return '';
    const normalized = stripTrailingDot(reqOrigin);
    if (targets.includes(normalized)) return reqOrigin;
    return previews.some((p) => p.test(normalized)) ? reqOrigin : '';
  };
}

/**
 * Builds the one Hono `app` from injected deps. Served three ways from this single
 * source: local `serve` (`main.ts`), the Firebase emulator, and the deployed
 * Cloud Functions v2 entry. Tests build it with fake deps.
 */
/**
 * Whether a thrown error is a real failure rather than a designed outcome.
 *
 * The SDK's default suppresses errors that carry a 3xx/4xx `status` property.
 * This app's domain errors carry no `status` — they are translated to codes in
 * `onError` — so without this every rejected credential would arrive as a
 * reported failure. An error stream dominated by working authentication is an
 * error stream nobody reads.
 *
 * `DomainError` subclasses are the vocabulary of expected outcomes:
 * unauthorized, invalid input, unsupported upload, model output that failed
 * validation past its repair cap. Everything else is unexpected by definition.
 */
function isUnexpected(error: unknown): boolean {
  return !(error instanceof DomainError);
}

export function createApp(deps: RunsDeps): Hono {
  const app = new Hono();

  /*
   * FIRST, ahead of even CORS. `sentry()` patches the Hono router so a
   * transaction is named for the matched route (`POST /runs/:id/answers`)
   * rather than the concrete path — without which every run id is its own
   * transaction name and nothing aggregates. The patch walks sub-apps at
   * registration time, and this app mounts five of them below, so registering
   * it after `app.route(...)` would only reach them retroactively.
   *
   * Registered only when a client exists. The middleware is harmless without
   * one, but it warns to the console every time it is constructed — and "no DSN
   * configured" is the normal state in tests and local dev, where a per-request
   * warning about an absent optional dependency is just noise that trains people
   * to ignore stderr.
   *
   * This middleware — not `onError` — owns error capture, because it is the
   * layer holding the request context. `onError` still maps errors to status
   * codes; it must NOT also capture, or every genuine failure arrives twice.
   */
  if (Sentry.getClient()) {
    app.use('*', sentry(app, { shouldHandleError: isUnexpected }));
  }

  // Bearer-token auth means no cookies, so origin policy is about who may call
  // the API from a browser, not credential leakage.
  app.use(
    '*',
    cors({
      /*
       * `sentry-trace` and `baggage` carry the browser's trace context so one
       * trace spans the click and the work it caused. They are NOT
       * CORS-safelisted, so omitting them here does not merely degrade tracing:
       * every cross-origin API call fails preflight and the app stops working.
       */
      allowHeaders: [
        'content-type',
        'authorization',
        'x-owner-id',
        'sentry-trace',
        'baggage',
      ],
      origin: corsMatcher(),
    }),
  );

  app.get('/health', (c) => c.json({ status: 'ok', service: 'cvgs-api' }));

  /*
   * The provider's callback, mounted on its own and BEFORE the owner-scoped
   * routes. It is the only route in this app that carries no session: PayPal has
   * none, and a signature over the raw body is what authorizes it instead.
   *
   * Its own mount rather than an exclusion inside the authenticated block, so
   * "which routes skip auth" is answered by reading this line, not by trusting a
   * matcher that a later refactor could widen without anyone noticing.
   */
  app.route('/', paymentsWebhookRoutes(deps));

  app.route('/', meRoutes(deps));
  app.route('/', careerProfileRoutes(deps));
  app.route('/', profileSourceRoutes(deps));
  app.route('/', usageRoutes(deps));
  app.route('/', templateRoutes(deps));
  app.route('/', intakeRoutes(deps));
  app.route('/', runsRoutes(deps));
  app.route('/', exportRoutes(deps));
  app.route('/', coverLetterRoutes(deps));
  app.route('/', billingRoutes(deps));

  // Map thrown domain errors to HTTP status codes in one place.
  app.onError((err, c) => {
    if (err instanceof UnauthorizedError) {
      // Expected, handled, and frequent — a rejected credential is the system
      // working. Reporting it would bury the failures that are not.
      return c.json({ error: 'unauthorized' }, 401);
    }
    if (err instanceof PaymentUnavailableError) {
      // Not configured is a state, not a fault: every other route still works,
      // and 503 says "this capability is off" rather than "something broke".
      return c.json({ error: 'payment_unavailable' }, 503);
    }
    if (err instanceof PaymentDeclinedError) {
      // The buyer's card or balance was refused. Nothing was charged, so the
      // page asks for another payment method.
      return c.json({ error: 'payment_declined' }, 402);
    }
    /*
     * NOT captured here — the Sentry middleware above already reports anything
     * `isUnexpected` accepts, with the request context attached. Capturing again
     * would double every genuine failure.
     */
    return c.json({ error: 'internal_error' }, 500);
  });

  return app;
}
