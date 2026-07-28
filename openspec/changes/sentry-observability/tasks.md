# Tasks: sentry-observability

## 1. The `Tracer` port (`domain-ports`, ADDED — `libs/core`)

- [x] 1.1 `libs/core/src/lib/ports/tracer.ts`: `SpanAttributes` (scalars only), `SpanHandle`,
      `Tracer.span(name, attributes, fn)`, and `noopTracer`. Zod-free, SDK-free. Export from
      `ports/index.ts`.
- [x] 1.2 Tests: `noopTracer` returns the wrapped value, re-raises the wrapped error unchanged, and
      records nothing.

## 2. LangGraph steps report themselves (`tailoring-pipeline`, MODIFIED — `libs/agents`)

- [x] 2.1 `PipelineDeps.tracer?: Tracer`, defaulting to `noopTracer` — every existing caller and
      test keeps working untouched.
- [x] 2.2 `callWithRepair` returns the attempt count alongside the result (internal to
      `libs/agents`; `LlmPort` is not touched).
- [x] 2.3 Wrap `job_analyst`, `gap_analyst`, `writer` and `cover_letter_writer` in a tracer span
      named for the node, with `cvgs.node`, the resolved model tier, and `cvgs.llm.attempts`.
      The writer's span must enclose the whole streamed call, not just its start.
- [x] 2.4 ~~Segment spans in `graph.ts`~~ — **not built.** `analyze` already gets a
      `gen_ai.invoke_agent` span from the SDK's LangGraph instrumentation, and the `write` /
      `coverLetter` segments are 1:1 with the single node span inside them, so a segment span
      would be a near-duplicate of a span already present. Two spans of the same duration is
      noise, not detail.
- [x] 2.5 Tests: with a recording fake tracer, a run emits one span per node with the expected
      names/attributes and no resume, job, or answer text in any attribute; with no tracer, results
      are byte-identical.

## 3. Backend SDK wiring (`observability`, ADDED — `apps/api`)

- [x] 3.1 Add `@sentry/hono` to `apps/api` (re-exports `@sentry/node`; the `honoIntegration` in
      `@sentry/node` is deprecated in favor of it).
- [x] 3.2 `apps/api/src/instrument.ts`: `Sentry.init` from `@sentry/hono/node` with dsn,
      `environment` (default `development`), `release`, `tracesSampleRate` (default `1.0`,
      env-overridable), `sendDefaultPii: false`, `httpIntegration({ maxIncomingRequestBodySize:
'none', ignoreIncomingRequests: /health })`, `langChainIntegration` and
      `langGraphIntegration` with `recordInputs`/`recordOutputs` pinned `false`, and `beforeSend` /
      `beforeSendTransaction` scrubbing personal-data field names and auth headers.
      **No DSN → no init.**
- [x] 3.3 `main.ts`: import `./instrument.js` **first**; flush after the Functions response so an
      instance shutdown cannot drop the event that explains the failure.
- [x] 3.4 Tests: init is skipped with no DSN; the scrubber removes `resume_text` / `job_text` /
      `answers` / `email` at any depth and strips `authorization`; `/health` is not traced.

## 4. Request-level tracing (`observability` + `firebase-project`, `apps/api`)

- [x] 4.1 `app.ts`: register `sentry(app)` from `@sentry/hono/node` **first in `createApp`, before
      the CORS middleware and before every `app.route(...)`** — the router patch only reaches
      sub-apps mounted after it, and `createApp` mounts five.
- [x] 4.2 `app.ts`: add `sentry-trace` and `baggage` to the CORS `allowHeaders`. **Blocking for the
      browser half** — without it every cross-origin call fails preflight.
- [x] 4.3 `Sentry.setUser({ id: ownerId })` — uid only, no email, no name. Implemented by
      **decorating the owner resolver** in `composition.ts`, not as a middleware: a middleware
      would have to resolve the owner a second time, and resolving means verifying a Firebase ID
      token on every request to learn something the request already computed.
- [x] 4.4 Expected domain outcomes are **not** reported. The `sentry()` middleware — not
      `onError` — owns error capture, since it holds the request context; `onError` maps status
      codes only, or every genuine failure would arrive twice. The middleware's default
      `shouldHandleError` suppresses errors carrying a 3xx/4xx `status` property, which this
      app's `DomainError`s do **not** have, so it is replaced with `isUnexpected` (anything that
      is not a `DomainError`). Caught by 4.5 — the first version reported every rejected
      credential.
- [x] 4.5 Tests: a preflight declaring `sentry-trace`/`baggage` is allowed; an unhandled error is
      reported once and a rejected credential not at all, asserted against a **real client with a
      capturing transport** (`trace-shape.spec.ts`) rather than a mock, since ESM namespaces
      cannot be spied.

## 5. Database spans as a composition-root decorator (`observability`, `apps/api`)

> Model-call spans need no code: `langChainIntegration` is on by default and instruments the
> `ChatAnthropic` runnable the adapter already calls, one `gen_ai` span per attempt with token
> usage. The `traceLlm` decorator an earlier draft called for is not written.
> Firestore does need code: the SDK's `firebaseIntegration` patches `@firebase/firestore` (the
> browser SDK), not `firebase-admin`.

- [x] 5.1 `telemetry.ts`: `traceStore(collection, port)` — a generic method proxy emitting a
      `db.query` span per call with `db.system`, `db.collection.name`, `db.operation.name`, and a
      result count for array returns. No adapter is edited.
- [x] 5.2 `telemetry.ts`: `sentryTracer` — the `Tracer` implementation, enforcing the scalar +
      length bound on attributes.
- [x] 5.3 `composition.ts`: wrap `runStore`, `coverLetterStore`, `profileStore`, `fileStore` and
      `meter`; pass `tracer: sentryTracer` into `createPipeline`. Every wrapper is pass-through
      when Sentry is not initialized.
- [x] 5.4 Tests: the decorator preserves return values and re-raises errors unchanged; a long
      string attribute is truncated; the metering reservation produces its own span.

## 6. Frontend (`observability`, ADDED — `apps/web`)

- [x] 6.1 Add `@sentry/react` to `apps/web`.
- [x] 6.2 `apps/web/src/instrument.ts`: `Sentry.init` with `browserTracingIntegration`,
      `tracePropagationTargets` scoped to `VITE_API_BASE_URL` only, environment/release from
      `VITE_*`, `sendDefaultPii: false`, and the same field scrubber. No Replay. No DSN → no init.
- [x] 6.3 `main.tsx`: import it before anything else; wrap `<AppRoot />` in `Sentry.ErrorBoundary`
      with a recovery affordance built from the existing primitives.
- [x] 6.4 Tests: init is skipped with no DSN; `tracePropagationTargets` contains the API origin and
      nothing else; the boundary renders the fallback and reports.

## 6b. Marketing site — errors only (`observability`, `apps/marketing`)

> `@sentry/browser` was installed, built and **measured** first: it added **29.3 kB gzipped** to a
> page that ships zero JS, ~4x its transferred weight, to watch fifteen optional inline lines.
> Disproportionate, so it was removed and replaced with the ~1 kB reporter below. No tracing, no
> session, no replay — a static page's page-load spans answer no question anyone is asking.

- [x] 6b.1 `apps/marketing/src/instrument.ts` — ~20 lines, **no dependency**: `error` +
      `unhandledrejection` listeners POSTing a Sentry envelope to the ingest endpoint derived from
      the DSN, with the same environment/release tags, `keepalive` so an unload-time failure still
      arrives, and a 5-event cap so a render loop cannot flood.
- [x] 6b.2 Gate the `<script>` on the DSN in `vite.config.mts` (`order: 'pre'`, so Vite sees the
      tag before it scans for entries). No DSN ⇒ no tag ⇒ no entry ⇒ output byte-identical to
      today. The page must not carry a bundle in case telemetry is wired later.
- [x] 6b.3 CI: `deploy-marketing` writes `apps/marketing/.env` with
      `VITE_MARKETING_SENTRY_DSN`, `production`, and the SHA.
- [x] 6b.4 Tests: DSN→endpoint parsing incl. malformed input; a healthy page sends nothing; an
      error becomes a well-formed 3-line envelope with the right environment and release; an
      unhandled rejection reports; the cap holds; no DSN registers no listener; the query string is
      dropped from the reported URL.
- [x] 6b.5 Measured both build shapes: 0 bundles / 9.4 kB gz without a DSN, 1 × 1.8 kB
      (**1.01 kB gz**) with one.
- [x] 6b.6 The module self-installs only when `MODE !== 'test'`; the suite calls `install()`
      itself. Found because the suite went flaky the moment a **real** DSN entered `.env`: importing
      the module registered live listeners against the production ingest endpoint, so any stray
      error in a test run became a genuine event in the production project. A test suite must not
      be able to write to production telemetry.

## 6c. Pay only for what is used (`observability`)

- [x] 6c.1 API: replace the SDK's **43** default integrations with an explicit allowlist of **13**
      (function form — an array would merge with the defaults and change nothing). Measured init
      69 ms → **34 ms**, and 30 fewer OTel require-hooks make every later module load cheaper on a
      cold start.
- [x] 6c.2 Drop `LocalVariables` — it attaches in-scope variable values to exception frames, and
      here those are the resume, the posting, and the answers. A **PII fix**, not a size one.
- [x] 6c.3 Drop `Modules` (stamps the whole dependency list on every event), `Console` (redundant
      with Cloud Logging, which is kept), and `Anthropic_AI` (would double-count spans
      `langChainIntegration` already emits).
- [x] 6c.4 Test asserting the allowlist stays one — naming the 24 frameworks/databases that must
      never appear in it, and the three refused for cause.
- [x] 6c.5 Web: `__SENTRY_DEBUG__: false` so the bundler drops the SDK's debug branches —
      **−7.9 kB raw / −2.83 kB gz**. `__SENTRY_TRACING__` stays on; it is what joins the click to
      the request. SPA total with the real DSN: 186.7 kB gz, of which Sentry is **+42.4 kB gz**.
      (An earlier draft reported 144 kB / −0.55 kB — measured on a build where the DSN was never
      picked up, so it compared Sentry-free against Sentry-free. Re-measured against a build proven
      to contain the DSN.)

## 7. Source maps + release (`firebase-project`, MODIFIED — build)

- [x] 7.1 Add `@sentry/vite-plugin` as a root dev dependency; enable it in
      `apps/web/vite.config.mts` **only when `SENTRY_AUTH_TOKEN` is set**, so local and fork builds
      are unaffected.
- [x] 7.2 Emit source maps **only when they will be uploaded and then deleted** — `build.sourcemap`
      is gated on the same token. Verified against a real build: the first version set
      `sourcemap: true` unconditionally, which left `assets/index-*.js.map` in `dist` — the
      directory Hosting serves — publishing the app's original source at a guessable URL.

## 8. Deployment configuration (`firebase-project`, MODIFIED — CI)

- [x] 8.1 `ci.yml` `deploy`: write `CVGS_SENTRY_DSN`, `CVGS_SENTRY_ENVIRONMENT=production`,
      `CVGS_RELEASE=${{ github.sha }}` (+ optional sample rate) into `apps/api/.env.deploy`
      alongside the existing keys, and `VITE_SENTRY_*` into the SPA `.env`.
- [x] 8.2 `ci.yml` `preview`: same `VITE_SENTRY_*` with `VITE_SENTRY_ENVIRONMENT=development`, so a
      preview channel never reports as production.
- [x] 8.3 Pass `SENTRY_AUTH_TOKEN` (secret) to both web build steps for source-map upload.
- [x] 8.4 Do **not** make the DSN a hard requirement of the deploy — an unset DSN must degrade to
      no telemetry, never to a failed deploy.

## 9. Documentation

- [x] 9.1 `.env.example`: the new `CVGS_SENTRY_*` / `VITE_SENTRY_*` keys, grouped under this change,
      with the "unset ⇒ no telemetry" contract stated.
- [x] 9.2 `apps/api/README.md`: the one-time Sentry setup — project, DSN, the CI variables/secret,
      and the two environments — next to the existing CD section.
- [x] 9.3 `CLAUDE.md` / `openspec/ROADMAP.md`: record the change and renumber #24–#26 → #25–#27.

## 10. Verification

- [x] 10.1 `pnpm nx run-many -t lint typecheck test build` green.
- [x] 10.2 Built artifacts inspected. API: `sendDefaultPii: false`,
      `maxIncomingRequestBodySize: 'none'` and both `recordInputs/recordOutputs: false` present in
      `dist`. `instrument.js` is the **first** `require` in the compiled `main.js`, ahead of
      `hono` and `firebase-functions` — the init ordering survives esbuild. Browser bundle built
      with a DSN: `sentry-trace` and `baggage` present, the API origin present as a propagation
      target, **no Replay symbols**, and no `.js.map` in `dist`.
- [x] 10.3 Span tree verified **offline** (`apps/api/src/trace-shape.spec.ts`): a real Sentry
      client with a capturing transport, asserting the actual envelopes contain `db.query` spans
      naming collection + operation + result count, a `gen_ai.invoke_agent` span per LangGraph
      node carrying the model tier and all four token counts, that node span sharing the request's
      **trace id** (proof of nesting through `AsyncLocalStorage`, with no plumbing between the
      layers), and a 5,000-character attribute arriving truncated.
- [ ] 10.4 **Remaining, needs credentials:** point a real Sentry project at a deploy and confirm
      the browser half joins the same trace — the one link no offline test can prove, since it
      depends on the deployed CORS policy admitting the two headers.
