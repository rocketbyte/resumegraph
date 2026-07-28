# Proposal: sentry-observability

## Why

The product is deployed and nothing watches it. When a run fails in production the only evidence is
a `console.error` in Cloud Logging with no request, no user, no trace, and no link to the browser
action that started it. Two failures in the applied history were found only because someone
happened to try the app: `web-auth-signin` (#13) — every request 401'd and the user sat on "Please
sign in" — and `deploy-readiness` (#12), where a secret never reached the runtime and every request
failed identically. Both were invisible in dev and in tests. Both would have been a single error
event with a stack trace and an environment tag.

Cost has the same blind spot from the other side. `llm-cost-optimization` (#11) was authored
**from measurement** — a real run cost ~7× its estimate because a repair loop re-ran whole nodes at
full price — and the measurement came from reading `console.info('[usage]')` lines by hand. That
signal exists per node, per run, and today it aggregates nowhere. A retry storm on the writer is
the single most expensive failure this system can have, and it currently announces itself as a
larger invoice a month later.

The third gap is causal. A slow run has three candidate causes — the Anthropic call, a Firestore
read, or the function's own cold start — and no way to tell them apart. The pipeline makes exactly
3 LLM calls and the request path makes a bounded set of Firestore calls, so a trace that spans
**browser click → API request → Firestore operation → model call** answers that question directly
rather than by inference.

## What Changes

- **ADDED** `observability`: error reporting across **all three** deployed surfaces, and distributed
  tracing across the two that do work — one trace joining a browser interaction to the API request
  it caused, the database operations that request performed, and the model calls inside it. The
  marketing site gets errors only, at a deliberately different weight (see Non-goals). Every event and trace is tagged
  with a **deployment environment** (`production` for the main branch, `development` for every
  non-production deploy including PR preview channels) and a **release** (the commit SHA), so a
  regression is attributable to a deploy and preview noise never contaminates production data.
- **ADDED** to `observability`: **per-operation attributes as the metric surface** — model id and
  the four token counts (input, output, cache-read, cache-write) on each model-call span, and
  collection plus operation on each database span. Token usage already flows back from the
  pipeline as `NodeUsage` and is discarded after a `console.info`; this change gives it somewhere
  to aggregate.
- **MODIFIED** `firebase-project` (owner #4, previously modified by #12, #22, #23): CORS gains the
  two trace-propagation headers, without which the browser preflight fails and **every** API call
  from the SPA breaks; and continuous deployment supplies the environment + release to both
  surfaces at build and deploy time.

## Impact

- **Owner:** owns `observability`. Modifies `firebase-project`. Instrumentation is a **decorator
  applied in the composition root**, not code smeared through the adapters: `apps/api/src/
telemetry.ts` wraps the injected `RunStore` / `CoverLetterStore` / `ProfileStore` /
  `ResumeFileStore` / `LlmPort` in tracing versions of the same interfaces. No adapter changes, no
  port changes, and `libs/core` and `libs/agents` gain **no dependency** — they stay framework-free
  and never learn that Sentry exists.
- **Cost:** **zero LLM spend change.** No new prompt, node, call site, or model-output field. The
  instrumentation reads token counts the pipeline already returns. Infra cost is the Sentry plan
  itself plus a few hundred bytes of egress per request; span creation is in-process. Trace sampling
  is a single environment variable, so the rate is a deploy-time decision rather than a code change.
- **PII:** this is the change most able to leak, so it is designed against it. Resume text, job
  descriptions, interview answers, cover letters and email addresses **MUST NOT** leave the runtime.
  Concretely: request and response **bodies are never attached**, `sendDefaultPii` is off,
  span attributes carry only counts/ids/model names, and a scrubbing hook drops the known-sensitive
  request fields before an event is sent — belt and braces, so a future integration that starts
  attaching bodies still cannot ship one. The account's **uid** is attached (pseudonymous, no email,
  no name) because "which account is failing" is the question support actually has; it is the one
  identifier this change transmits, and it is deleted along with the account by
  `pii-retention-deletion` (#25) having never been the source of record. Session Replay is **not**
  enabled — see Non-goals.

## Non-goals

- **No Session Replay.** A replay of this product is a video of somebody's resume. Masking is
  opt-out by construction, and one unmasked field is a disclosure. If it is ever wanted it deserves
  its own decision, not a line in an init call.
- **No tracing, session, or replay on the marketing site.** It gets **error reporting only**, and
  not via the SDK — see the design's "The marketing site pays 1 kB, not 29". `public-marketing-site`
  (#23) ruled out "analytics, tag manager, or marketing pixel", and that still holds: those are
  tools whose purpose is to follow people. A reporter that sets no cookie, reads no storage,
  identifies nobody, and makes no request at all unless the page throws is a different thing, and
  the landing page is the one surface where a silent failure costs a visitor who will never tell us.
  Performance tracing there **is** refused — it would mean a request per visitor to measure a static
  page nobody is asking a question about.
- **No server-side source map upload.** The API is transpiled, not bundled (`bundle: false`), so a
  server stack trace already names the right file and a near-right line. The browser bundle is
  minified and genuinely unreadable, so **that** one gets source maps.
- **No uptime checks, alert rules, dashboards, or on-call routing.** Those are configured in the
  Sentry UI against the data this change produces; they are operations, not code.
- **No log pipeline replacement.** Cloud Logging keeps the full `console` stream. This change adds
  a second, structured signal; it does not migrate the first one.
- **No tracing of the marketing build, CI, or the emulator suite.**
- **No custom performance budgets or Web Vitals thresholds.** The browser SDK reports Web Vitals by
  default; deciding what counts as too slow is a later, evidence-based call.
