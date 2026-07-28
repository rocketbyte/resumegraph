import * as Sentry from '@sentry/hono/node';

/**
 * Sentry initialization for `apps/api`.
 *
 * MUST be the first import of `main.ts`. The SDK instruments modules as they are
 * required, so anything loaded before `init()` runs is never patched. esbuild
 * emits CJS `require` calls in declaration order, so "first import" survives the
 * build literally — and because `apps/api` builds with `bundle: false` and ships
 * a pruned `node_modules`, `hono`, `firebase-admin` and LangChain are still real
 * runtime requires that instrumentation can intercept. A bundled artifact would
 * have inlined them and produced traces with no automatic spans in them.
 *
 * `@sentry/hono/node` rather than `@sentry/node`: it re-exports the whole Node
 * SDK and adds a Hono router patch, so a transaction is named for the MATCHED
 * ROUTE (`POST /runs/:id/answers`). Without it every run id is its own
 * transaction name and no aggregate exists. `@sentry/node`'s own
 * `honoIntegration` is deprecated in favor of this package.
 */

/** Personal-data field names, scrubbed from any outgoing event at any depth. */
const SENSITIVE_KEYS = new Set([
  'resume_text',
  'job_text',
  'resume_object',
  'answers',
  'answer',
  'questions',
  'question',
  'letter',
  'paragraphs',
  'verdict',
  'resume_proof',
  'email',
  'first_name',
  'last_name',
  'name',
]);

/** Request headers that identify or authenticate, never useful in a report. */
const SENSITIVE_HEADERS = ['authorization', 'cookie', 'x-owner-id'];

const REDACTED = '[redacted]';

/** Sentry events are shallow; anything deeper than this is not context we need. */
const MAX_SCRUB_DEPTH = 8;

/**
 * Remove known personal-data fields wherever they appear.
 *
 * This is the last of four barriers, not the only one — nothing in this
 * configuration attaches a request body in the first place. It exists because
 * the failure it guards against is silent and permanent: an integration added
 * later that starts attaching payloads would otherwise ship resumes with no
 * error, no test failure, and no way to recall what was sent.
 */
function scrub(value: unknown, depth = 0): unknown {
  // Fail CLOSED at the depth limit. Returning the subtree as-is would make the
  // recursion guard itself the leak: anything nested past the limit would ship
  // unread. Sentry events are shallow, so this drops nothing that matters.
  if (depth > MAX_SCRUB_DEPTH) return REDACTED;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrub(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
    out[key] = SENSITIVE_KEYS.has(key.toLowerCase())
      ? REDACTED
      : scrub(v, depth + 1);
  }
  return out;
}

function scrubEvent<T extends object>(event: T): T {
  const scrubbed = scrub(event) as T;
  const request = (scrubbed as { request?: { headers?: unknown } }).request;
  const headers = request?.headers;
  if (headers && typeof headers === 'object') {
    for (const header of SENSITIVE_HEADERS) {
      for (const key of Object.keys(headers as Record<string, unknown>)) {
        if (key.toLowerCase() === header) {
          (headers as Record<string, unknown>)[key] = REDACTED;
        }
      }
    }
  }
  return scrubbed;
}

/**
 * Environment. Deliberately defaults to `development`, never `production`: a
 * surface that forgot to declare itself must look like noise, not corrupt the
 * data everyone reasons about during an incident. CI sets it to `production`
 * only for deploys of `main`.
 */
const environment = process.env['CVGS_SENTRY_ENVIRONMENT'] ?? 'development';

const dsn = process.env['CVGS_SENTRY_DSN'];

/**
 * The integrations this app actually uses. Everything else is dropped.
 *
 * The Node SDK enables **43** by default, for a catalogue of frameworks and
 * databases: Express, Fastify, Koa, Hapi, Connect, Mongo, Mongoose, MySQL,
 * Postgres, Prisma, Redis, Kafka, GraphQL, Tedious, Amqplib… This app runs Hono
 * over Firestore and uses none of them. Each one is an OpenTelemetry
 * instrumentation that hooks module loading to wait for a package that will
 * never be required — paid for on **every cold start** of a function whose whole
 * cost model is scaling to zero and starting again.
 *
 * Two are dropped for stronger reasons than being unused:
 *
 * - **LocalVariables** attaches the values of in-scope variables to exception
 *   frames. In this codebase the in-scope variables are the resume, the posting,
 *   and the candidate's answers. It is a debugging aid whose function is exactly
 *   the disclosure this change is built to prevent.
 * - **Modules** stamps the full installed-dependency list onto every event —
 *   dozens of lines of `@nx/*` and `@swc/*` on a report about a failed run.
 *
 * `Console` (breadcrumbs) is dropped as redundant rather than harmful: the same
 * lines are already in Cloud Logging, which this change does not replace.
 * `Anthropic_AI` goes because the model is reached through `@langchain/anthropic`
 * — `langChainIntegration` explicitly skips wrapping the provider to avoid
 * double-counting, so the provider integration would only add a second span for
 * a call already traced.
 */
const USED_INTEGRATIONS = new Set([
  // Outgoing fetch spans — this is what attributes a slow run to the model
  // provider rather than to our own code. (`Http` is re-added below with
  // options, so it is not listed here.)
  'NodeFetch',
  // Error plumbing. Without these a crash is silent, which is the whole point.
  // `InboundFilters` was renamed `EventFilters`; both are listed so this set
  // does not silently drop it on an SDK upgrade.
  'InboundFilters',
  'EventFilters',
  'FunctionToString',
  'LinkedErrors',
  'RequestData',
  'OnUncaughtException',
  'OnUnhandledRejection',
  'NodeSystemError',
  // Source lines around a stack frame, and runtime/OS context. Both read from
  // the deployed artifact and the process, never from request data.
  'ContextLines',
  'Context',
]);

/**
 * Requests whose trace is always kept, whatever the sample rate.
 *
 * These are the billable ones: `POST /runs` (two model calls), `POST
 * /runs/:id/answers` (the 60–120s writer), `POST /runs/:id/cover-letter`, and
 * the extraction in `POST /intake/*`. They are rare, they are slow, they are
 * the only requests that cost money, and they are the entire reason this
 * instrumentation exists.
 *
 * Sampling them like ordinary traffic is the failure mode to avoid: at 10% you
 * would discard nine out of ten of exactly the traces you built this to see, and
 * a retry storm — the most expensive failure this system has — would show up as
 * one sampled example instead of a trend.
 *
 * Matched on the raw span name (`POST /runs/8f2c…/answers`), because sampling is
 * decided when the span starts, BEFORE the Hono middleware renames it to the
 * matched route. The prefix holds either way.
 */
const ALWAYS_TRACED = /^(POST|PUT) \/(runs|intake)/;

/**
 * Production defaults to 10%, everything else to 100%.
 *
 * The default is per-environment rather than a single constant because the two
 * want opposite things: a preview or a local run is debugging, where a missing
 * trace is the whole problem and the volume is a handful of requests; production
 * is a bill. `CVGS_SENTRY_TRACES_SAMPLE_RATE` overrides either.
 */
const READ_SAMPLE_RATE = Number(
  process.env['CVGS_SENTRY_TRACES_SAMPLE_RATE'] ??
    (environment === 'production' ? '0.1' : '1.0'),
);

/**
 * Sample by what the request costs, not by a flat rate.
 *
 * Order matters, and the first rule deliberately overrides the browser's
 * decision. If the SPA sampled a trace out and the user then starts a run,
 * honouring that would throw away the server side of the one request worth
 * recording. A server-only trace of a 90-second writer call is worth far more
 * than no trace; the browser span is the least interesting part of it.
 *
 * For everything else the parent decision is honoured, so a trace the SPA
 * sampled IN stays whole end-to-end rather than arriving as a dangling half.
 */
function tracesSampler(ctx: {
  name?: string;
  inheritOrSampleWith?: (fallback: number) => number;
  parentSampled?: boolean;
}): number | boolean {
  const fallback = ALWAYS_TRACED.test(ctx.name ?? '') ? 1 : READ_SAMPLE_RATE;
  // `inheritOrSampleWith` is the SDK's supported form. Guarded because older
  // context shapes (and the unit tests' hand-built contexts) do not carry it.
  if (typeof ctx.inheritOrSampleWith === 'function') {
    return ctx.inheritOrSampleWith(fallback);
  }
  if (typeof ctx.parentSampled === 'boolean') return ctx.parentSampled;
  return fallback;
}

/**
 * No DSN means no SDK. Local dev, tests, and forks run with nothing configured,
 * and every wrapper downstream degrades to calling straight through — so the
 * uninstrumented path is the same code, not a second untested one.
 */
if (dsn && !process.env['VITEST']) {
  Sentry.init({
    dsn,
    environment,
    release: process.env['CVGS_RELEASE'],
    tracesSampler,
    /*
     * PII barrier 1. `sendDefaultPii: false` already implies the two settings
     * below; they are restated because a later change to this one flag would
     * otherwise quietly open two payload channels at once.
     */
    sendDefaultPii: false,
    /*
     * The FUNCTION form replaces the default set. Passing an array instead would
     * merge with all 43 defaults and change nothing.
     */
    integrations: (defaults) => [
      ...defaults.filter((i) => USED_INTEGRATIONS.has(i.name)),
      // Re-added with explicit options; these replace the same-named defaults.
      Sentry.httpIntegration({
        maxIncomingRequestBodySize: 'none',
        // Firebase's own liveness probes would otherwise be most of the traffic.
        ignoreIncomingRequests: (urlPath) => urlPath.startsWith('/health'),
      }),
      // These instrument the ChatAnthropic runnable and the compiled graph. Both
      // default `recordInputs`/`recordOutputs` to whatever `sendDefaultPii`
      // says; here the inputs ARE the resume and the posting, so the default is
      // pinned rather than inherited.
      Sentry.langChainIntegration({
        recordInputs: false,
        recordOutputs: false,
      }),
      Sentry.langGraphIntegration({
        recordInputs: false,
        recordOutputs: false,
      }),
    ],
    beforeSend: (event) => scrubEvent(event),
    beforeSendTransaction: (event) => scrubEvent(event),
  });
}

export {
  scrubEvent,
  SENSITIVE_KEYS,
  USED_INTEGRATIONS as SENTRY_INTEGRATIONS,
  tracesSampler,
  READ_SAMPLE_RATE,
};
