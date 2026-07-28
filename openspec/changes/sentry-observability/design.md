# Design: sentry-observability

## Context

Two runtime surfaces. `apps/web` is a Vite/React SPA on Firebase Hosting. `apps/api` is one Hono
app served three ways from a single `createApp(deps)` — a local `serve()`, the Firebase emulator,
and a **Cloud Functions v2** `onRequest` on Node 22 — with `libs/agents` running a LangGraph.js
graph in-process behind it. `libs/core` is framework-free (zod only) and `libs/agents` may import
only `libs/core` plus LangChain/LangGraph. The composition root (`apps/api/src/composition.ts`)
already builds every dependency behind a port interface.

That last fact decides most of this design: **there is already a seam around every I/O boundary**,
so tracing does not need to be written into any adapter.

## Goals / Non-Goals

**Goals**

- One trace from a browser interaction through the API request, the LangGraph steps, each model
  call, and each database operation.
- Errors on both runtime surfaces, attributed to an environment and a release.
- `production` for main, `development` for every other deploy, including preview channels.
- Token counts and database operations queryable as aggregates.
- No resume text, job text, answer, or letter body ever leaves the runtime.

**Non-Goals**

- Session Replay, marketing-site instrumentation, server source maps, alert configuration.
  See the proposal.

## What the SDK already does, and what is left to build

The first draft of this design hand-rolled a request middleware, an `LlmPort` tracing decorator, and
a store tracing decorator. Reading the installed SDK (v10.68) changed three of those decisions, so
the shape below is what survived contact with it.

| Layer                       | Provided by the SDK                                                                                                                  | Verdict                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| Hono request + route naming | `@sentry/hono` — patches the router, so transactions are named `POST /runs/:id/answers`, sub-apps included                           | **Use it**                               |
| LangChain model calls       | `langChainIntegration` (default on) — `gen_ai` spans with model and token usage, on the `ChatAnthropic` runnable we already call     | **Use it**                               |
| LangGraph graph invocation  | `langGraphIntegration` (default on) — `gen_ai.create_agent` on `compile()`, `gen_ai.invoke_agent` on the compiled graph's `invoke()` | **Use it, but insufficient** — see below |
| Firestore                   | `firebaseIntegration` patches **`@firebase/firestore`**, the client SDK. The API uses `firebase-admin` / `@google-cloud/firestore`   | **Does not apply** — build it            |
| LangGraph **node steps**    | nothing                                                                                                                              | **Build it**                             |

Two gaps therefore remain, and they are exactly the two things asked for.

**LangGraph steps.** `langGraphIntegration` traces the _graph_, not its nodes: one
`gen_ai.invoke_agent` span covering `job_analyst → gap_analyst` together. And the `writer` — the
most expensive node in the product — is not in the graph at all; it is called directly as a
streamed function, so it produces no span of its own from the graph integration. Node-level
visibility has to come from the nodes.

**Firestore.** The Firebase integration is for the browser SDK's modular API (`getDocs`, `addDoc`).
The server talks to `@google-cloud/firestore` through `firebase-admin` and is untouched by it.

| Surface    | Package               | Why this one                                                                                                                                                                                |
| ---------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api` | `@sentry/hono`        | Re-exports the whole of `@sentry/node` and adds the Hono router patch. The alternative, `@sentry/node`'s own `honoIntegration`, is **deprecated in this version** in favor of exactly this. |
| `apps/web` | `@sentry/react`       | `@sentry/browser` plus the React error boundary. The SPA has one root; a boundary there is the difference between a reported crash and a white screen.                                      |
| build      | `@sentry/vite-plugin` | Uploads browser source maps and stamps the release. Minified React stack traces are unreadable, which makes an error report an alert rather than a diagnosis.                               |

`@sentry/google-cloud-serverless` was installed, evaluated, and removed. Its draw was
`wrapHttpFunction`'s flush-before-response, but it warns on every cold start when the client was
initialized by another SDK package, and its `honoIntegration` path is the deprecated one. Firebase
Functions v2 runs on Cloud Run — a long-lived container, not a freeze-after-response sandbox — so
the flush guarantee is worth one explicit `Sentry.flush()` in the Functions entry, not a second SDK
package and a permanent warning.

## Initialization order, and why the build does not defeat it

Sentry's Node auto-instrumentation patches modules as they are required, so `Sentry.init()` must
run before anything it instruments is loaded. `apps/api/src/instrument.ts` is therefore the **first
import** of `main.ts`; esbuild emits CJS `require` calls in declaration order, so "first import"
survives the build literally.

The build helps here rather than hurting. `apps/api` builds with **`bundle: false`** and ships a
pruned `node_modules` (`prune-lockfile` + `copy-workspace-modules`), so `firebase-admin`, `hono`,
and the HTTP stack are real runtime `require`s that instrumentation can still intercept. A bundled
artifact would have inlined them and silently produced a trace with no automatic spans in it.

## The trace, layer by layer

```
browser  pageload / navigation / ui.action              (@sentry/react)
  └── http.client  POST /runs/:id/answers               ← sentry-trace + baggage on the wire
        └── http.server  POST /runs/:id/answers         (@sentry/hono — route-parameterized)
              ├── db.query  firestore runs.get          (traceStore decorator)
              ├── db.query  firestore usage.reserve     (traceStore decorator)
              └── gen_ai.invoke_agent  writer           (Tracer port, from inside the node)
                    ├── gen_ai.chat  claude-sonnet-5    (langChainIntegration, automatic)
                    └── gen_ai.chat  claude-sonnet-5    ← a repair attempt, as a sibling
```

On the analyze half, `langGraphIntegration` contributes its own `gen_ai.invoke_agent` span for the
compiled graph, and the two node spans nest inside it.

Nesting is implicit: the SDK keeps the active span in `AsyncLocalStorage`, so a span started deep
inside `libs/agents` attaches to the request span without either layer knowing about the other.

### Layer 1 — the browser

`browserTracingIntegration()` instruments `fetch` and adds `sentry-trace` / `baggage` headers to
requests whose URL matches `tracePropagationTargets`, which is set to the API origin
(`VITE_API_BASE_URL`) and nothing else. Propagating to third parties would leak our trace ids to
Firebase and Anthropic for no benefit.

> **The single highest-risk line in this change.** Those two headers are not CORS-safelisted, so
> they turn every API call into a preflight that the deployed API currently **rejects** —
> `app.ts` allows `content-type`, `authorization`, `x-owner-id` and no more. Shipping the browser
> half without adding `sentry-trace` and `baggage` to `allowHeaders` is a total outage of the app,
> not a degraded trace. The two edits are inseparable and the CORS test covers it.

### Layer 2 — the request

`sentry(app)` from `@sentry/hono/node` owns this layer: per-request isolation scope, trace
continuation from the incoming headers, and — the part worth the dependency — a **router patch**
that names the transaction from the _matched route_. Without it, `/runs/8f2c…/answers` is its own
transaction name, every run is its own endpoint, and no aggregate exists.

Two ordering constraints, both load-bearing:

- **`sentry(app)` must be registered before `app.route(...)`.** The patch walks sub-apps at
  registration time; sub-apps mounted first are only patched retroactively, and `createApp` mounts
  five of them. It goes first in `createApp`, ahead of even the CORS middleware.
- **`instrument.ts` must be the first import of `main.ts`,** so `init` runs before the modules it
  instruments are required.

`/health` is dropped by `ignoreIncomingRequests`. Firebase's own probes would otherwise be most of
the traffic.

The owner uid is attached by a second, four-line middleware after the resolver has run —
`Sentry.setUser({ id })`, nothing else.

### Layer 3 — the LangGraph steps, via a Tracer port

`langGraphIntegration` gives one span for the whole compiled graph and nothing for the `writer`,
which is not part of it. Per-node timing has to be reported by the nodes.

`libs/agents` cannot import Sentry — the architecture rule is not negotiable and the pipeline is
also unit-tested with a fake LLM and no network. But LangGraph node boundaries are exactly what the
user needs to see, and the graph is the only place that knows them.

So `domain-ports` gains a **`Tracer`** port: framework-free, four lines of interface, with a
`noopTracer` default.

```ts
export interface Tracer {
  span<T>(
    name: string,
    attributes: SpanAttributes,
    fn: (span: SpanHandle) => Promise<T>,
  ): Promise<T>;
}
```

`PipelineDeps.tracer` defaults to `noopTracer`, so every existing test and the whole of
`libs/agents` behaves identically with no Sentry present. `apps/api` supplies the Sentry-backed
implementation from the composition root.

**Why not a LangChain callback handler**, which also observes node boundaries: its payloads carry
the node's _inputs_, which here are the resume and the job description. Building the PII boundary
on remembering to strip a framework's callback payload is the wrong shape. The port carries only
what a node explicitly passes, so there is no channel for a resume to travel down.

The same reasoning governs the SDK's own AI integrations, which are kept but **pinned**:
`langChainIntegration` and `langGraphIntegration` take `recordInputs` / `recordOutputs`, defaulting
to whatever `sendDefaultPii` says. Defaults that track another setting are how a later, unrelated
change to that setting silently starts shipping resumes, so both are set to `false` explicitly.

Nodes report `cvgs.node`, the model tier they resolved, and `cvgs.llm.attempts` — the repair count
that `llm-cost-optimization` (#11) had to reconstruct by hand from `console.info` lines. To get it,
`callWithRepair` returns the attempt count alongside its result; that is internal to `libs/agents`
and does not touch `LlmPort`.

### Layer 4 — model calls, for free

`langChainIntegration` is on by default and injects a callback handler into every LangChain
runnable, which is precisely what `createAnthropicLlm` invokes. Each call — including each repair
re-prompt, since `callWithRepair` issues a fresh `invoke` per attempt — becomes its own `gen_ai`
span carrying the model id and token usage. The Anthropic adapter is not edited, and the
`traceLlm` decorator the first draft called for is not written.

A repair therefore appears as what it is: N sibling model calls under one node span, with N token
counts. That is the signal `llm-cost-optimization` (#11) had to reconstruct by hand.

### Layer 5 — the database, as a composition-root decorator

The SDK's Firebase integration does not reach `firebase-admin`, so this layer is built.

None of the four Firestore/Storage adapters are edited. Instead `apps/api/src/telemetry.ts`
exports one decorator, applied where the dependency is already being chosen:

```ts
runStore: traceStore('runs', overrides.runStore ?? createFirestoreRunStore()),
```

`traceStore` is generic over any port object: it proxies every method into a `db.query` span named
`` `firestore ${collection}.${method}` `` with `db.system`, `db.collection.name`,
`db.operation.name`, and a result count where the return value is an array. One function
instruments `RunStore`, `CoverLetterStore`, `ProfileStore`, `ResumeFileStore` and the `UsageMeter`
— including the metering reservation, the one database operation whose latency directly gates a
billable call.

This is why the change touches so little code: **instrumentation is a decorator at the composition
root, not a concern of the thing being instrumented.** It also means the in-memory dev stores are
traced by the same code, so a trace has the same shape locally as in production.

## Paying only for what is used

The SDK's defaults are sized for "any Node app". This is one Hono app on Firestore, deployed to a
function whose entire cost model is scaling to zero and starting again — so every default is a
cold-start tax until it is justified.

**43 default integrations → 13.** The dropped 30 are OpenTelemetry instrumentations hooking module
loading to wait for packages that will never be required: Express, Fastify, Koa, Hapi, Connect,
Mongo, Mongoose, MySQL, MySQL2, Postgres, PostgresJS, Prisma, Redis, Kafka, Amqplib, GraphQL,
Tedious, GenericPool, LruMemoizer, VercelAI, OpenAI, Google GenAI. Init time measured 69 ms → 34 ms,
and 30 fewer require-hooks means every subsequent module load in the function is cheaper too.

Three of the drops are not merely about size:

- **LocalVariables** attaches in-scope variable values to exception frames. In this codebase the
  in-scope variables are the resume, the posting, and the candidate's answers. It is a debugging aid
  whose function is precisely the disclosure the rest of this design exists to prevent.
- **Modules** stamps the full installed-dependency list onto every event — dozens of lines of
  `@nx/*` and `@swc/*` attached to a report about a failed run.
- **Anthropic_AI** would double-count: the model is reached through `@langchain/anthropic`, and
  `langChainIntegration` deliberately skips wrapping the provider for exactly this reason.

`Console` breadcrumbs are dropped as **redundant** rather than harmful — those lines are already in
Cloud Logging, which this change does not replace.

The allowlist is asserted in a test naming the frameworks and databases that must never appear in
it. It is a set of strings, which is the kind of thing that grows back by accident.

On the browser, `__SENTRY_DEBUG__: false` lets the bundler drop the SDK's debug-logging branches:
**−7.9 kB raw, −2.83 kB gz**. `__SENTRY_TRACING__` stays on — browser tracing is what joins a click
to the request it caused, which is the whole point.

Measured on the SPA, with the real DSN configured:

| Web build                      | raw      | gzip         |
| ------------------------------ | -------- | ------------ |
| no Sentry                      | 479.8 kB | 144.3 kB     |
| Sentry, SDK defaults           | 614.1 kB | 189.5 kB     |
| Sentry, debug branches dropped | 606.2 kB | **186.7 kB** |

So the SPA pays **+42.4 kB gz** for error reporting plus the browser half of the end-to-end trace,
on top of a bundle already carrying React, the router and the Firebase client. That is the price of
the one thing no server-side instrumentation can provide — the link from "the button did nothing"
to the model call that timed out — and it is charged on an authenticated app behind a sign-in, not
on the public page. The marketing site's 0.95 kB is the same decision made where the answer differs.

> These figures replace an earlier draft's. That draft measured a build in which the DSN was not
> actually picked up, so it was comparing Sentry-free against Sentry-free and reported both the
> total and the flag's saving far too low. A number that cheap should have been the tell.

## The marketing site was measured, then left alone

The commercial page is the funnel's first step, so a silent failure there costs a visitor who never
reports it. Both ways of watching it were built and measured before either was judged:

| Marketing build          | JS bundles | Transferred (gzip)     |
| ------------------------ | ---------- | ---------------------- |
| as it is                 | 0          | 9.4 kB (HTML + CSS)    |
| with `@sentry/browser`   | 1 x 86 kB  | 38.7 kB (**+29.3 kB**) |
| with a ~20-line reporter | 1 x 1.8 kB | 10.3 kB (**+0.95 kB**) |

The SDK was disqualified immediately: roughly **4x the page's transferred weight** to watch fifteen
inline lines that are already written to be optional. The 1 kB version survived that objection, and
was still dropped — `public-marketing-site` (#23) moved the app to its own origin specifically so
the commercial page would carry no third-party script, and on a page with essentially no code that
can fail, keeping that property outweighs the errors it would catch.

The number is recorded because it is the reusable part: if the page ever grows real JavaScript, the
decision changes, and this is what it costs.

## Environments and releases

| Deploy                | environment   | release    |
| --------------------- | ------------- | ---------- |
| push to `main` → prod | `production`  | commit SHA |
| PR preview channel    | `development` | commit SHA |
| local / emulator      | `development` | unset      |

The value is passed in, never inferred from a hostname: preview channel hosts are minted per deploy
and the API is a single deployed function serving both. CI writes `CVGS_SENTRY_ENVIRONMENT` into
`apps/api/.env.deploy` (the same path `CVGS_CORS_ORIGIN` already travels) and
`VITE_SENTRY_ENVIRONMENT` into the SPA's build-time `.env`.

**When unset, the environment is `development`.** The default must be the one that cannot corrupt
production data — a surface that forgets to declare itself should look like noise, not like prod.

The DSN is not a secret (it is embedded in the browser bundle by construction) so it travels the
same non-secret config path rather than Secret Manager. The **`@sentry/vite-plugin` auth token
is** a secret and is a CI secret, with upload skipped when it is absent so local and fork builds
still work.

## Sampling: by what a request costs, not a flat rate

Production must not trace everything. But a flat low rate is the wrong instrument here, because
this app's traffic is bimodal: a handful of rare, minutes-long, billable requests, and a constant
trickle of cheap reads. Sampling both at 10% keeps the noise and discards the signal — nine out of
ten of exactly the traces this change exists to produce.

So the API samples per route:

| Request                                                         | Prod     | Why                                                |
| --------------------------------------------------------------- | -------- | -------------------------------------------------- |
| `POST /runs`, `/runs/:id/answers`, `/cover-letter`, `/intake/*` | **100%** | rare, slow, the only ones that cost money          |
| `GET /runs`, `/me`, `/usage`, …                                 | 10%      | frequent, cheap, low diagnostic value              |
| `/health`                                                       | never    | dropped at `ignoreIncomingRequests`                |
| browser pageload / navigation                                   | 10%      | the click-to-request link, on a sample of sessions |

The route rate is a **fallback, never an override**. When a trace arrives with a sampling decision
already made, that decision wins — expressed through the SDK's `inheritOrSampleWith(fallback)`.

An earlier version of this design forced billable routes to 100% even against `parentSampled:
false`, on the reasoning that losing the server side of a 90-second writer call was worse than an
incomplete trace. Checking it against Sentry's documentation showed that to be wrong on both counts:

> "We advise against overriding the parent sampling decision because it will break distributed
> traces."

And the harm is not only the broken trace. **Sentry extrapolates aggregate metrics from the sample
rate**, so forcing 100% onto a trace whose parent declared 10% corrupts the token and cost
aggregates this instrumentation exists to produce. The override defended one trace by poisoning the
numbers.

In practice the route rule still applies to most runs: the interview takes minutes, so the browser's
idle transaction has closed by submit time and there is no inbound decision to inherit.

Defaults are per **environment**, not one constant: production is tuned as above, everything else
stays at 100%. A preview or a local run is debugging, where a missing trace is the whole problem and
the volume is a handful of requests; production is a bill. `CVGS_SENTRY_TRACES_SAMPLE_RATE` /
`VITE_SENTRY_TRACES_SAMPLE_RATE` override either.

**None of this touches error reporting.** Sampling here governs performance traces only; error
events are controlled by `sampleRate`, left at 1.0. Cutting tracing to zero would still report every
crash and every failed run — which is what makes an aggressive trace cut cheap to make.

The browser has no equivalent per-route rule — a pageload's sampling decision is made before anyone
knows whether this visit will start a run, so there is nothing to key on. That asymmetry is covered
by rule 1 above: the expensive work is never lost, only the click-to-request link on the sampled-out
visits. It is why the browser rate can be set as low as 5% without losing anything that matters.

An empty override string is treated as unset rather than as `0`. CI writes the key unconditionally,
so an unset repo variable arrives as `""` — and `Number("")` is `0`, which would silently disable
tracing altogether while looking configured.

## Metrics without a metrics API

The ask — "database transactions and metrics" — is served by **attributes on spans** rather than a
separate metric stream: token counts and cache disposition on `gen_ai` spans, collection and
operation on `db` spans. Sentry aggregates span attributes directly, so `p95 duration of
firestore runs.update` and `sum of output tokens by model, by day` are queries over data the traces
already carry.

The alternative — a dedicated custom-metrics API — was rejected for two reasons: it would be a
second, separately-maintained signal that can disagree with the traces, and the JS SDK's custom
metrics surface has already been withdrawn and reintroduced once. Span attributes are the stable
substrate, and a metric derived from a trace can always be drilled into; a standalone counter
cannot.

## PII: four independent barriers

Resume text and interview answers are the densest personal data this product holds, and an error
reporter's default instinct is to attach request context. Each barrier below is sufficient alone;
they are all present because the failure mode is silent and permanent.

1. **`sendDefaultPii: false`**, plus `maxIncomingRequestBodySize: 'none'` on `httpIntegration` and
   `recordInputs: false` / `recordOutputs: false` pinned on both AI integrations. Each of those
   three defaults _already_ follows `sendDefaultPii`; they are restated so that changing one
   setting later cannot quietly turn on three payload channels.
2. **Nothing attaches a body.** The Hono middleware records method, matched route, status and
   request headers — never the body. Headers are scrubbed of `authorization`, `cookie` and
   `x-owner-id` in `beforeSend` regardless.
3. **The attribute pipe is too narrow to fit one.** The Sentry-backed `Tracer` accepts numbers,
   booleans, and strings, and truncates strings to a small cap before recording. A resume cannot
   pass through it even if a future contributor passes one.
4. **`beforeSend` / `beforeSendTransaction` scrub by field name** — `resume_text`, `job_text`,
   `answers`, `answer`, `letter`, `body`, `email`, `first_name`, `last_name` — anywhere in the
   event, before it is sent.

The one identifier transmitted is the account **uid**, via `setUser({ id })`. It carries no email
and no name, it is already the key by which every store is scoped, and "which account is this
failing for" is the question that actually arrives. `pii-retention-deletion` (#25) deletes the
account; Sentry holds a copy of the id and never the source of record, and Sentry's own retention
expires it.

## Failure posture

Observability must never be the reason a request fails.

- **No DSN → no SDK.** `Sentry.init` is skipped when the DSN is unset, and every wrapper degrades
  to calling through. Local dev, tests, and forks run unchanged with nothing configured.
- **The tracer is `noopTracer` by default**, so `libs/agents` has no notion of a missing tracer.
- **Wrappers never introduce a throw.** The decorators re-raise what the wrapped call raised and
  add nothing of their own.
- Tests run with `VITEST` set and no DSN, so the suite stays offline and the SDK stays inert.

## Alternatives considered

- **Cloud Logging + Cloud Trace instead.** Already present, already free, and already the thing
  that failed to surface #12 and #13 — it holds no browser session, so a trace cannot begin where
  the user's problem begins. Keeping it is not in tension with this change; both run.
- **OpenTelemetry SDK direct, Sentry as one exporter.** Portable, and the right answer at a larger
  scale. It is more moving parts than a product this size can justify, and Sentry's Node SDK is
  already OTel underneath — the exit remains open.
- **Instrumenting inside the adapters.** Five files edited instead of one decorator, five places
  to forget, and framework code in the layer whose whole purpose is to isolate it.
- **A LangChain callback handler for node spans.** Rejected above on the PII boundary.
