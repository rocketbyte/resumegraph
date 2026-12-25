import * as Sentry from '@sentry/react';

/**
 * Sentry initialization for the SPA. Imported first in `main.tsx`, before React
 * renders, so a crash during the first paint is still reported.
 *
 * This half is what makes the trace end-to-end: `browserTracingIntegration`
 * instruments `fetch` and attaches `sentry-trace` / `baggage` to API calls, and
 * the API continues that trace rather than starting its own. Without it there
 * are two unrelated traces and no way to get from "the button did nothing" to
 * the model call that timed out.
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

const REDACTED = '[redacted]';
const MAX_SCRUB_DEPTH = 8;

/**
 * What Google puts in its return address (#177). `index.html` clears it before
 * anything loads, but the browser's own timing record of the page keeps the
 * address it was opened at, and the page-load spans are named after it.
 */
const GOOGLE_RETURN = /(\/calendar\/google\/return)\?[^\s"']*/g;

/** See the API's copy of this: same rule, same reasons, other side of the wire. */
function scrub(value: unknown, depth = 0): unknown {
  // Fail closed at the limit, so the recursion guard cannot become the leak.
  if (depth > MAX_SCRUB_DEPTH) return REDACTED;
  if (typeof value === 'string') return value.replace(GOOGLE_RETURN, '$1');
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

export function scrubEvent<T extends object>(event: T): T {
  return scrub(event) as T;
}

const dsn = import.meta.env.VITE_SENTRY_DSN;

/**
 * Only the product's own API. Propagating trace headers to a third party would
 * hand our trace ids to Firebase and Anthropic for no benefit, and would trip
 * their CORS policies rather than ours.
 */
export function tracePropagationTargets(
  apiBaseUrl: string | undefined,
): (string | RegExp)[] {
  if (!apiBaseUrl) return [];
  try {
    return [new URL(apiBaseUrl).origin];
  } catch {
    // A relative base (same-origin deploy) — match same-origin requests only.
    return [/^\//];
  }
}

/**
 * Trace sample rate for the browser: 10% in production, 100% elsewhere.
 *
 * Per-environment rather than one constant, because the two want opposite
 * things. A preview or a local run is debugging — a handful of requests, where a
 * missing trace is the whole problem. Production is a bill.
 *
 * Exported so the rule is testable; an explicit override wins over both.
 */
export function browserSampleRate(
  environment: string | undefined,
  override: string | undefined,
): number {
  if (override !== undefined && override !== '') {
    const parsed = Number(override);
    if (Number.isFinite(parsed)) return parsed;
  }
  return environment === 'production' ? 0.1 : 1.0;
}

/** No DSN means no SDK: local dev and tests run with nothing configured. */
export function initTelemetry(): void {
  if (!dsn) return;
  Sentry.init({
    dsn,
    // Never `production` by default — an undeclared surface must look like
    // noise, not corrupt the data read during an incident. CI sets `production`
    // only for main, and `development` for preview channels.
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT ?? 'development',
    release: import.meta.env.VITE_SENTRY_RELEASE,
    integrations: [
      Sentry.browserTracingIntegration({
        // Long LLM requests are the point of tracing here, so the default
        // idle-timeout heuristics must not close the transaction early.
        idleTimeout: 15_000,
      }),
    ],
    /*
     * 10% in production, 100% everywhere else.
     *
     * The browser has no equivalent of the API's per-route rule: a pageload's
     * sampling decision is made before anyone knows whether this visit will
     * start a run, so there is nothing to key on. That asymmetry is deliberate
     * and covered on the server — the API always traces a run in full, even when
     * the SPA sampled the trace out, so the expensive work is never lost. What a
     * low browser rate costs is the click-to-request link on 90% of visits, not
     * the run itself.
     */
    tracesSampleRate: browserSampleRate(
      import.meta.env.VITE_SENTRY_ENVIRONMENT,
      import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE,
    ),
    tracePropagationTargets: tracePropagationTargets(
      import.meta.env.VITE_API_BASE_URL,
    ),
    /*
     * No Session Replay, deliberately. A replay of this product is a video of
     * somebody's resume; masking is opt-out by construction and one unmasked
     * field is a disclosure. If it is ever wanted it deserves its own decision.
     */
    sendDefaultPii: false,
    beforeSend: (event) => scrubEvent(event),
    beforeSendTransaction: (event) => scrubEvent(event),
  });
}
