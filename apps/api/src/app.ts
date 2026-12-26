import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';
import { sentry } from '@sentry/hono/node';
import { HTTPException } from 'hono/http-exception';
import {
  ApplicationLimitError,
  ApplicationVersionConflictError,
  AssessmentExpiredError,
  AssessmentServiceError,
  AssessmentsNotConfiguredError,
  AssessmentTopicRejectedError,
  applicationEtag,
  LlmIncompleteOutputError,
  LlmValidationExhaustedError,
  MisconfiguredError,
  ModelBusyError,
  MODEL_BUSY_RETRY_AFTER_SECONDS,
  EmailUnverifiedError,
  AppCheckFailedError,
  AccountRequiredError,
  CalendarAuthorizationError,
  CalendarNotConfiguredError,
  CalendarNotConnectedError,
  CalendarSyncFailedError,
  GoogleRequestError,
  GoogleUnavailableError,
  ManagedInGoogleError,
  RoundAlreadyAttachedError,
  GuestLimitError,
  PaymentDeclinedError,
  PaymentUnavailableError,
  PriceMismatchError,
  RateLimitedError,
  ReauthenticationRequiredError,
  UnauthorizedError,
  UnsupportedMediaTypeError,
} from '@resumegraph/core';
import {
  InvalidMergePlanError,
  SemanticRepairExhaustedError,
} from '@resumegraph/agents';
import { Sentry } from './telemetry.js';
import { runsRoutes } from './routes/runs.js';
import { exportRoutes } from './routes/export.js';
import { coverLetterRoutes } from './routes/cover-letters.js';
import { meRoutes } from './routes/me.js';
import { accountRoutes } from './routes/account.js';
import { translationRoutes } from './routes/translation.js';
import { careerProfileRoutes } from './routes/career-profile.js';
import { profileSourceRoutes } from './routes/profile-sources.js';
import { templateRoutes } from './routes/templates.js';
import { usageRoutes } from './routes/usage.js';
import { intakeRoutes } from './routes/intake.js';
import { billingRoutes } from './routes/billing.js';
import { referralRoutes } from './routes/referral.js';
import { couponRoutes } from './routes/coupons.js';
import { paymentsWebhookRoutes } from './routes/payments-webhook.js';
import { guestRoutes } from './routes/guest.js';
import { publicRoutes, sharingRoutes } from './routes/sharing.js';
import { assessmentRoutes } from './routes/assessments.js';
import { extensionRoutes } from './routes/extension.js';
import { applicationRoutes } from './routes/applications.js';
import { interviewRoutes } from './routes/interviews.js';
import { calendarRoutes, calendarWebhookRoutes } from './routes/calendar.js';
import { reminderRoutes } from './routes/reminders.js';
import { insightsRoutes } from './routes/insights.js';
import type { ApiDeps } from './composition.js';
import { APP_CHECK_HEADER, appCheck } from './app-check.js';
import { isDevRuntime } from './runtime.js';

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

  if (isDevRuntime()) return '*';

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
const MB = 1024 * 1024;

/**
 * The two routes that take a file, as base64 JSON: a 5 MB file is ~6.7 MB on
 * the wire. Everything else is a form or an edit.
 */
const UPLOAD_ROUTES = new Set(['/intake/resume', '/career-profile/sources']);

/**
 * Bodies are bounded BEFORE a handler reads them. The upload routes compare
 * the decoded file with 5 MB, but only after buffering and decoding the whole
 * request — a 400 MB body would be held in a 512 MiB instance first.
 * `bodyLimit` checks `Content-Length` and also counts a streamed body, so a
 * missing or understated header does not get past it.
 */
const uploadLimit = bodyLimit({
  maxSize: 7 * MB,
  onError: (c) => c.json({ error: 'payload_too_large' }, 413),
});
const defaultLimit = bodyLimit({
  maxSize: 1 * MB,
  onError: (c) => c.json({ error: 'payload_too_large' }, 413),
});

export function createApp(deps: ApiDeps): Hono {
  const app = new Hono();

  /*
   * FIRST, ahead of even CORS. `sentry()` patches the Hono router so a
   * transaction is named for the matched route (`POST /runs/:id/answers`)
   * rather than the concrete path — without which every run id is its own
   * transaction name and nothing aggregates. The patch walks sub-apps at
   * registration time, and this app mounts several below, so registering it
   * after `app.route(...)` would only reach them retroactively.
   *
   * Registered only when a client exists. The middleware is harmless without
   * one, but it warns to the console every time it is constructed — and "no DSN
   * configured" is the normal state in tests and local dev.
   *
   * It does NOT capture errors: `onError` does, through `reportFailure`, so the
   * response can carry the report's reference. `onError` runs inside this
   * middleware's request scope, so the report still has the request context.
   */
  if (Sentry.getClient()) {
    app.use('*', sentry(app, { shouldHandleError: () => false }));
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
       * `if-match` is the same trap for every edit: applications, rounds and
       * reminders send their version in it, so without it no change saves.
       */
      allowHeaders: [
        'content-type',
        'authorization',
        'if-match',
        'x-owner-id',
        APP_CHECK_HEADER,
        'sentry-trace',
        'baggage',
      ],
      /* Not safelisted either: without it the app cannot say when to try again. */
      exposeHeaders: ['retry-after'],
      origin: corsMatcher(),
    }),
  );

  /*
   * The API serves JSON and event streams, never a document, so there is no
   * page for a CSP to protect. Cross-origin resource policy stays off: the SPA
   * is another origin by design, and CORS above is what decides who may read.
   */
  app.use(
    '*',
    secureHeaders({
      xFrameOptions: 'DENY',
      referrerPolicy: 'no-referrer',
      crossOriginResourcePolicy: false,
      crossOriginOpenerPolicy: false,
    }),
  );
  app.use('*', async (c, next) => {
    await next();
    if (!c.res.headers.has('Cache-Control')) {
      c.header('Cache-Control', 'no-store');
    }
  });
  app.use('*', (c, next) =>
    UPLOAD_ROUTES.has(c.req.path)
      ? uploadLimit(c, next)
      : defaultLimit(c, next),
  );

  app.use('*', appCheck(deps.appCheck));

  /* `mode` lets the load-test driver refuse any target that is not a load-test
     deployment — production never says it. `release` is what a rollback checks
     it restored (`release-versioning`, #120); CI sets it, nothing else does. */
  app.get('/health', (c) =>
    c.json({
      status: 'ok',
      service: 'cvgs-api',
      ...(process.env['CVGS_LOAD_TEST'] === '1' && { mode: 'load-test' }),
      ...(process.env['CVGS_VERSION'] && {
        release: process.env['CVGS_VERSION'],
      }),
    }),
  );

  /*
   * The providers' callbacks, mounted on their own and BEFORE the owner-scoped
   * routes. They carry no session: PayPal and Google have none. A signature over
   * the raw body authorizes PayPal's; a secret only Google was given, its.
   *
   * Its own mount rather than an exclusion inside the authenticated block, so
   * "which routes skip auth" is answered by reading this line, not by trusting a
   * matcher that a later refactor could widen without anyone noticing.
   */
  app.route('/', paymentsWebhookRoutes(deps));
  app.route('/', calendarWebhookRoutes(deps));

  app.route('/', meRoutes(deps));
  app.route('/', accountRoutes(deps));
  app.route('/', careerProfileRoutes(deps));
  app.route('/', profileSourceRoutes(deps));
  app.route('/', usageRoutes(deps));
  app.route('/', templateRoutes(deps));
  app.route('/', intakeRoutes(deps));
  app.route('/', translationRoutes(deps));
  app.route('/', runsRoutes(deps));
  app.route('/', exportRoutes(deps));
  app.route('/', coverLetterRoutes(deps));
  app.route('/', applicationRoutes(deps));
  app.route('/', interviewRoutes(deps));
  app.route('/', calendarRoutes(deps));
  app.route('/', reminderRoutes(deps));
  app.route('/', insightsRoutes(deps));
  app.route('/', billingRoutes(deps));
  app.route('/', referralRoutes(deps));
  app.route('/', couponRoutes(deps));
  app.route('/', guestRoutes(deps));
  app.route('/', extensionRoutes(deps));
  app.route('/', sharingRoutes(deps));
  app.route('/', assessmentRoutes(deps));
  app.route('/', publicRoutes(deps));

  /*
   * Every thrown error gets a deliberate status, in one place. Expected
   * outcomes are answered and not reported; everything else is reported and
   * the response carries the report's reference, so a candidate can quote it.
   */
  app.onError(async (err, c) => {
    if (err instanceof HTTPException && err.status < 500) {
      return err.getResponse();
    }
    if (err instanceof UnauthorizedError) {
      return c.json({ error: 'unauthorized' }, 401);
    }
    if (err instanceof AppCheckFailedError) {
      // Not from the app. Counted in logs by the check itself, not reported:
      // under enforcement every scripted request would page someone.
      return c.json({ error: 'app_check_failed' }, 401);
    }
    if (err instanceof AccountRequiredError) {
      // A guest asked for account-only work; the app offers sign-up (#117).
      return c.json({ error: 'account_required' }, 403);
    }
    if (err instanceof GuestLimitError) {
      return c.json({ error: 'guest_limit', limit: err.limit }, 429);
    }
    if (err instanceof EmailUnverifiedError) {
      // Verifying is one click in the app; the account is otherwise fine.
      return c.json({ error: 'email_unverified' }, 403);
    }
    if (err instanceof ReauthenticationRequiredError) {
      // Nothing was touched; the app signs the person in again and retries.
      return c.json({ error: 'reauthentication_required' }, 403);
    }
    if (err instanceof RateLimitedError) {
      c.header('Retry-After', String(err.retryAfterSeconds));
      return c.json({ error: 'rate_limited' }, 429);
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
    if (err instanceof UnsupportedMediaTypeError) {
      return c.json({ error: 'unsupported_media_type' }, 415);
    }
    if (err instanceof ApplicationVersionConflictError) {
      // The edit was made against an older version; the client reloads.
      c.header('ETag', applicationEtag(err.current_version));
      return c.json(
        { error: 'version_conflict', version: err.current_version },
        412,
      );
    }
    if (err instanceof ApplicationLimitError) {
      return c.json({ error: 'limit_reached', limit: err.limit }, 409);
    }
    if (err instanceof AssessmentsNotConfiguredError) {
      // A deployment without the assessment service: the section says so (#146).
      return c.json({ error: 'assessments_unavailable' }, 503);
    }
    if (err instanceof AssessmentTopicRejectedError) {
      return c.json({ error: 'topic_rejected' }, 422);
    }
    if (err instanceof AssessmentExpiredError) {
      // The paper expired during the take; the app offers a fresh start.
      return c.json({ error: 'assessment_expired' }, 410);
    }
    if (err instanceof CalendarNotConfiguredError) {
      return c.json({ error: 'calendar_unavailable' }, 503);
    }
    if (err instanceof CalendarSyncFailedError) {
      // Reported where it failed, and retried by the server (#177).
      return c.json({ error: 'calendar_sync_failed' }, 503);
    }
    if (err instanceof CalendarAuthorizationError) {
      return c.json({ error: err.reason }, 400);
    }
    if (
      err instanceof CalendarNotConnectedError ||
      err instanceof ManagedInGoogleError ||
      err instanceof RoundAlreadyAttachedError
    ) {
      return c.json({ error: err.code }, 409);
    }
    const reference = await deps.reportFailure(err, {
      process: 'request',
      step: `${c.req.method} ${c.req.routePath}`,
    });
    const refer = reference ? { reference } : {};
    if (err instanceof ModelBusyError) {
      // Reported — sustained, it means capacity must grow — but answered as busy.
      c.header('Retry-After', String(MODEL_BUSY_RETRY_AFTER_SECONDS));
      return c.json({ error: 'model_busy', ...refer }, 503);
    }

    if (err instanceof AssessmentServiceError) {
      c.header('Retry-After', String(err.retryAfterSeconds));
      return c.json({ error: 'assessment_service_error', ...refer }, 503);
    }
    if (
      err instanceof GoogleUnavailableError ||
      err instanceof GoogleRequestError
    ) {
      // Google did not answer, or refused, while the owner was connecting (#177).
      return c.json({ error: 'google_unavailable', ...refer }, 503);
    }
    if (err instanceof MisconfiguredError) {
      // The caller learns only that the service is not serving, never which
      // setting is wrong.
      return c.json({ error: 'service_unavailable', ...refer }, 503);
    }
    if (
      err instanceof LlmValidationExhaustedError ||
      err instanceof LlmIncompleteOutputError ||
      err instanceof SemanticRepairExhaustedError ||
      err instanceof InvalidMergePlanError
    ) {
      return c.json({ error: 'model_output_failed', ...refer }, 502);
    }
    if (err instanceof PriceMismatchError) {
      return c.json({ error: 'price_changed', ...refer }, 409);
    }
    return c.json({ error: 'internal_error', ...refer }, 500);
  });

  return app;
}
