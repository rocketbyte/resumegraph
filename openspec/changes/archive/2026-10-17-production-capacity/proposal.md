# production-capacity

## Why

The stack scales horizontally, but its limits were set to cap cost at launch, and nothing has
measured what it can carry. Under a traffic spike, these are the failures, in the order they
arrive:

1. **The model provider's rate limit.** A busy or rate-limited Anthropic answer surfaces as a
   generic 500 (`analyze_failed`) or an SSE `error`. The app cannot tell "try again in a
   minute" from "something broke". LangChain's retry count is its default rather than a
   decision.
2. **One function serves everything.** Rewrite streams hold a slot for 60–120 s. PDF text
   extraction holds up to 5 MB in memory. Library reads take milliseconds. All of it shares
   512 MiB instances capped at 20 × 8 = 160 requests in flight, so a queue of rewrites starves
   the reads that paint the app.
3. **Cold starts.** `minInstances` is 0, so the first request after idle waits seconds.
4. **The renderer** allows 5 concurrent PDFs.
5. **Listing reads whole documents.** `GET /runs` reads every run in full — resume text,
   answers, the tailored result — to build summary cards. Cost and latency grow with each
   document an account keeps.
6. **Free allowances invite fake sign-ups.** Nothing proves a request came from the real app,
   and a password account needs no verified email to draw the free allowance.
7. **Nobody is told.** There are no uptime checks, alert policies or budget alerts. Sentry
   reports errors, but nothing pages anyone when the service is down or at its ceiling.
8. **No load test exists**, and there is no way to run one without paying for model calls.

## What Changes

- **Two functions, one app.**
  - `api` serves quick requests: 512 MiB, concurrency 80, `minInstances` 1.
  - `apiWork` serves long work (model calls, extraction, rendering): 1 GiB, concurrency 8,
    and a higher ceiling.
  - Both run the same Hono app, so a misrouted call still works, only on the wrong instance
    class. The web client sends long work to `VITE_API_WORK_URL` and falls back to
    `VITE_API_BASE_URL` when it is unset, so the first deploy needs no new variable.
  - Every instance bound is a deploy-time parameter (`API_MIN_INSTANCES`,
    `API_MAX_INSTANCES`, `WORK_MAX_INSTANCES`), so capacity is tuned in `.env.deploy`
    without a code change.
- **Backpressure for model capacity.**
  - The Anthropic adapter sets its retry count explicitly.
  - A rate-limited or overloaded provider becomes a `ModelBusyError`, answered as
    `503 model_busy` with `Retry-After`. That covers analysis (the run is refunded and
    retryable, as today), the rewrite stream (an `error` event with code `model_busy`), and
    every other route.
  - The web client treats a platform 429/503 on long work as busy, not broken.
  - The global cap on concurrent model calls is `WORK_MAX_INSTANCES` × 8. It is sized against
    the Anthropic organisation's limits, as documented.
- **Renderer ceiling** becomes a parameter of `tools/deploy-render-service.sh`, defaulting
  to 20.
- **Cheap listings.**
  - A run stores its own `summary`, written by the store on create and on any update that
    changes it. `listByOwner` reads only that field, and a run written before this change
    gains one the first time it is listed.
  - Cover-letter listings select only their summary fields.
  - `GET /runs?limit=&cursor=` adds cursor pagination (newest first, backed by a composite
    index). Without `limit` the response is unchanged. The library keeps loading every
    summary, because its search and filters run in the browser, and a summary is a few
    hundred bytes.
- **Abuse resistance.** Both controls are **off by default** and switched on per
  environment, because turning them on needs console setup first.
  - **Firebase App Check** (reCAPTCHA Enterprise). The web attaches a token when
    `VITE_APP_CHECK_SITE_KEY` is set. The API verifies it when `CVGS_APP_CHECK` is
    `monitor` (log only) or `enforce` (401 `app_check_failed`). The health check and the
    payment webhook are exempt.
  - **A verified email for password accounts.** The web sends a verification email at
    sign-up and, when `VITE_REQUIRE_VERIFIED_EMAIL=1`, shows a banner with resend and
    re-check. When `CVGS_REQUIRE_VERIFIED_EMAIL=1`, the API refuses every write and every
    piece of model work from an unverified password account (`403 email_unverified`).
    Reads, `PATCH /me` and `DELETE /me` are still served.
- **Monitoring as code.** `tools/setup-monitoring.sh` creates:
  - an email notification channel;
  - uptime checks on both functions' `/health`;
  - alert policies for uptime failure, 5xx ratio and instances at the ceiling;
  - optionally, a billing budget with 50/90/100 % alerts.
- **Load testing.**
  - `CVGS_LLM=fake` swaps the model for a deterministic stand-in with realistic latency, so
    a staging project can carry a full load test at no model cost. The composition root
    refuses it in a deployed runtime unless `CVGS_LOAD_TEST=1` is also set.
  - `tools/load-test/run.mjs` creates test users through the Auth REST API and ramps
    virtual users through the real flow (profile, usage, analysis, the streamed rewrite,
    listing). It reports latency percentiles and errors per endpoint, and cleans up with
    `DELETE /me`.
- **Documentation.** `docs/production-capacity.md` holds the capacity model, sizing formulas,
  the knobs and their costs, staging and load-test steps, the monitoring set-up, abuse
  controls, and a pre-launch checklist.

## Non-goals

- **Multi-region compute.** Firestore is already multi-region (`nam5`); the functions run in
  one region (`us-central1`), roughly 99.5–99.9 % availability. A second compute region and a
  global load balancer are a separate decision.
- **A queue for model work.** Requests are refused fast with `Retry-After` rather than queued.
  A durable queue (Cloud Tasks) is warranted only if measured demand exceeds provider
  capacity for sustained periods.
- **Paging the library screen.** See above: its search is client-side, and summaries are small.
- **Running the monitoring script or the load test against production.** Both are operator
  actions. The load test must never run against production.

## Impact

- **Capabilities.** Introduces `production-capacity`, and adds requirements to
  `api-protection` (App Check, verified email) and `runs-api` (summary listing, pagination).
- **Adapter ownership.** The Anthropic adapter (#6) gains error translation and explicit
  retries. The Firestore run and cover-letter adapters (#6, #18) gain the summary projection.
  `apps/api/src/dev/load-test-llm.ts` is new and owned here.
- **API.** A second function, `apiWork`, and the `ModelBusyError` → 503 mapping. There is a
  new expected outcome `EmailUnverifiedError`, and a new error `AppCheckFailedError`.
- **Cost.**
  - `minInstances: 1` on `api` costs about $5–10/month idle.
  - Monitoring and uptime checks are within the free tier.
  - **Zero LLM spend** from this change. The load test uses the fake model.
- **PII.** None added. The run `summary` holds exactly what `GET /runs` already returned (ids,
  enums, dates, scores and the owner-given name), and it is deleted with the run. App Check
  tokens and verification state are not stored. Load-test users are synthetic
  (`@example.invalid`) and delete themselves.
- **Deployment.**
  - The first deploy creates `apiWork`.
  - The operator then sets the GitHub variable `VITE_API_WORK_URL` to its URL. Until then,
    long work keeps going to `api`.
