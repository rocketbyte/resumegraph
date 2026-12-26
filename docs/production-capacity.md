# Production capacity

How the API carries load, what limits it, how to size and change those limits, how to prove it
with a load test, and how production is watched. Introduced by `production-capacity` (#98).

> The numbers below are the defaults and a sizing method, not measurements. **Run the load
> test (§5) against staging before relying on any of them.**

## 1. Shape of the system

```
browser ──► Firebase Hosting (CDN) ──► SPA
   │
   ├──► api      (Cloud Functions v2 / Cloud Run)   quick requests
   │       512 MiB · 1 CPU · concurrency 80 · min API_MIN_INSTANCES · max API_MAX_INSTANCES · 60 s
   │
   └──► apiWork  (same app, other instance class)   model calls, extraction, rendering
           1 GiB · 1 CPU · concurrency 8 · min 0 · max WORK_MAX_INSTANCES · 600 s
                 │
                 ├──► Anthropic API          (the binding constraint)
                 ├──► cvgs-render (Cloud Run) 1 render per instance · RENDER_MAX_INSTANCES
                 └──► Firestore / Cloud Storage / Firebase Auth
accountDeletionSweep (hourly, 1 instance)
```

Both functions serve **the same Hono app**. The web chooses the function:
`VITE_API_WORK_URL` for long work, `VITE_API_BASE_URL` for everything else. A request that
reaches the other function still works; it only runs on the wrong instance class. Long work is:

- `POST /runs`, `POST /runs/:id/answers` and `POST /runs/:id/retry`;
- `POST /runs/import`, `POST /intake/resume` and `POST /career-profile/sources`;
- cover-letter generation;
- PDF export.

## 2. What limits throughput, in order

| #   | Limit                                                                                      | Where it is set                       | What happens when it is hit                                                                                                                                                                           |
| --- | ------------------------------------------------------------------------------------------ | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Anthropic rate limits** (requests, input and output tokens per minute, per organisation) | Anthropic console, by usage tier      | The SDK retries twice, then `ModelBusyError`. The API answers `503 model_busy` with `Retry-After: 30`; the app says "busy, try again in a minute". Analysis is refunded, and the run stays retryable. |
| 2   | **`apiWork` slots** = `WORK_MAX_INSTANCES × 8`                                             | `.env.deploy` / GitHub variable       | The platform queues briefly, then answers 429. The app reads a 429 without our error body as busy.                                                                                                    |
| 3   | **`api` slots** = `API_MAX_INSTANCES × 80`                                                 | `.env.deploy` / GitHub variable       | Same, for reads. At default settings this is far above any realistic need.                                                                                                                            |
| 4   | **Renderer** = `RENDER_MAX_INSTANCES` concurrent first renders                             | `tools/deploy-render-service.sh`      | Renders queue, then time out (45 s service, 25 s API). Cached PDFs are unaffected.                                                                                                                    |
| 5   | **Per-account rate limits**                                                                | `CVGS_LIMIT_*` (`apps/api/README.md`) | 429 `rate_limited` for that account only.                                                                                                                                                             |
| 6   | **Firestore**                                                                              | Google-managed                        | No practical ceiling here. Every hot path is per-account documents, and no document is shared across accounts.                                                                                        |
| 7   | **Anthropic credit balance** (prepaid)                                                     | Anthropic console → Credits           | NOT a rate limit: at zero the provider refuses every request with a billing error. That is not a busy status, so every model call **fails** (reported to Sentry) until credit is added. See §3.1.     |

The numbers are the order a row is checked in, not the order it binds in. With today's limits
(§3.1) the credit balance binds first. Whether `apiWork` slots or Anthropic's rate limits come next
depends on the Haiku 5.5 limits, which are still to be read.

## 3. Sizing `WORK_MAX_INSTANCES`

Keep the platform cap **below** what the provider can serve. Refusing at our edge is cheaper and
clearer than accepting work the provider will refuse mid-stream.

```
concurrent long requests allowed  = WORK_MAX_INSTANCES × 8
tailoring runs per minute (demand) = R
seconds a run holds a slot         = S   (≈ 16 s on a long resume since #180; 60–150 s before)
concurrent runs needed             ≈ R × S / 60

provider output-token limit (OTPM) = L   (Anthropic console → Limits)
output tokens per run              = T   (logged per node as `[usage]`; measure it)
runs per minute the provider allows ≈ L / T
```

Choose `WORK_MAX_INSTANCES ≈ min(R × S / 60, L / T × S / 60) / 8`, rounded up, with 20–30%
headroom. Check input tokens per minute the same way. **Cache reads do not count** toward the
input-token limit (the console labels it "Input tokens (excl. cache reads)"), so prompt caching
(#11, #93) raises the input ceiling as well as cutting the bill.

**Worked example (assumed numbers, to replace with measured ones):** 30 runs per minute at peak,
150 s per run → 75 concurrent → `WORK_MAX_INSTANCES = 10`. If `[usage]` shows about 6k output
tokens per run, 30 runs per minute needs about 180k OTPM, so the Anthropic tier must allow it.
If it doesn't, the tier is the constraint and raising instances only moves where requests are
refused.

### 3.1 Measured limits (Anthropic console → Rate limits, 2026-09-26)

Per organisation, per minute, for the Default workspace:

| Model            | Used for                                    | Input tokens (excl. cache reads) | Output tokens | Requests |
| ---------------- | ------------------------------------------- | -------------------------------- | ------------- | -------- |
| Claude Haiku 5.5 | every step                                  | **not recorded yet**             | —             | —        |
| Claude Sonnet 5  | the fallback: a third attempt, or a refusal | 10M                              | 2M            | 10K      |

Since `ai-cost-and-speed` (#180) every step runs on Haiku 5.5, whose limits must be read in the
console before launch. A tailoring of a long resume writes about 4k output tokens in three calls, over
about 16 s of model time, so an `apiWork` slot is free about nine times sooner than before:

| Constraint                      | Runs per minute it allows                                            | Binds when                                   |
| ------------------------------- | -------------------------------------------------------------------- | -------------------------------------------- |
| Credit balance                  | spends (runs/min × $0.004) a minute                                  | always, eventually (§3.2)                    |
| `apiWork` slots (40 × 8)        | ≈ 900 (§5: ~240 concurrent, 16 s a run; worked out, not load-tested) | unknown until the Haiku limits are read      |
| Haiku 5.5 output tokens (L/min) | L ÷ 4k                                                               | at today's settings if L is under about 3.6M |
| Haiku 5.5 requests (R/min)      | R ÷ 3                                                                | at today's settings if R is under about 2.7K |

Before #180 our own `apiWork` ceiling refused first, fast and politely, and Anthropic's limits were far
above it. That is no longer known: shorter runs let far more of them through.

### 3.2 Cost per run

A tailoring costs **$0.004 cold and $0.003 warm** to serve (model and infrastructure, long
resume), measured 2026-12-25. The full breakdown, every plan's profit and the pricing
recommendations are in `docs/unit-economics.md`.

**The credit balance is the real risk.** It is prepaid: $750 bought, $728.58 left on
2026-09-26, which is roughly 190,000 tailorings at $0.004 of model cost. At the `apiWork` ceiling the
platform would spend about $3–4 a minute, so under sustained peak the balance lasts about three hours.
Before launch:

- Turn on **auto-reload** in the console, so the balance cannot reach zero.
- Set a **monthly spend limit** and **usage alerts** (also in §6).
- Re-measure when a prompt, a model, or the output schema changes, and re-read these tables
  whenever the tier, a price or `WORK_MAX_INSTANCES` changes.

**Cost per instance** (us-central1, approximate): an `apiWork` instance bills only while a
request is in flight, so its cost follows usage. The warm `api` instance
(`API_MIN_INSTANCES=1`) bills idle CPU and memory: about $5–10 a month.

## 4. Changing capacity

| Knob                                                           | Where                                                                                                             | Deploy              |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------- |
| `API_MIN_INSTANCES`, `API_MAX_INSTANCES`, `WORK_MAX_INSTANCES` | GitHub variables of the same name (CI writes them into `.env.deploy`); `apps/api/.env.deploy` for a manual deploy | The next API deploy |
| `RENDER_MAX_INSTANCES`                                         | `RENDER_MAX_INSTANCES=… tools/deploy-render-service.sh <project>`                                                 | Immediate           |
| Anthropic limits                                               | Anthropic console (usage tier; request an increase)                                                               | Immediate           |
| Per-account limits                                             | `CVGS_LIMIT_*_PER_HOUR`                                                                                           | The next API deploy |

The Firebase CLI **refuses a non-interactive deploy with an unset param**, even one with a
default. CI therefore always writes all three, falling back to 1, 20 and 40.

**First deploy of `apiWork`:**

1. Merge. CI creates `apiWork`. Until step 2, the web keeps sending long work to `api`, which
   serves it.
2. Copy `apiWork`'s URL from the deploy log or the console (`https://apiwork-<hash>-uc.a.run.app`).
   Set it as the GitHub variable `VITE_API_WORK_URL`.
3. Re-run the deploy. The web now splits its traffic.

## 5. Load testing (staging only)

**Never against production.** The script refuses any target whose `/health` does not report
`mode: "load-test"`, and production cannot report it: `CVGS_LOAD_TEST=1` without
`CVGS_LLM=fake` makes a deployed API refuse to serve.

1. **A staging Firebase project.** One exists: `resume-graph-stack-staging`, with
   email/password Auth, Firestore (`nam5`), the bucket `resume-graph-stack-staging-files`, and
   placeholder secrets that the fake model never reads.
2. **Deploy the API to it** with, in its `.env.deploy`:
   ```
   CVGS_LLM=fake              # canned model output, no provider calls or spend
   CVGS_LOAD_TEST=1           # allowances never refuse; /health says mode: load-test
   CVGS_FAKE_LLM_LATENCY_MS=8000   # writer call; other calls take a third
   API_MIN_INSTANCES=0
   API_MAX_INSTANCES=20
   WORK_MAX_INSTANCES=40      # match what production will run
   CVGS_LIMIT_REWRITE_PER_HOUR=100000   # a few synthetic accounts stand in for many people
   ```
   - Keep `CVGS_REQUIRE_VERIFIED_EMAIL` off in staging: load-test accounts are never verified.
   - **Deploy with Node 22** (`nvm use 22`). Under Node 20, npm silently skips
     `@google-cloud/firestore` (an optional dependency that requires Node 22), and the deploy
     fails with "Cannot find module".
   - Set `FUNCTIONS_DISCOVERY_TIMEOUT=60` if the CLI times out loading the code.
   - The first deploy to a new project can race Artifact Registry. Re-deploy the function that
     failed.
   - Swap the staging values into `apps/api/.env.deploy` only for the deploy, and restore the
     production file afterwards.
3. **Run it:**
   ```sh
   node tools/load-test/run.mjs \
     --api https://api-<hash>-uc.a.run.app --work https://apiwork-<hash>-uc.a.run.app \
     --firebase-key <staging web API key> \
     --users 100 --vus 100 --ramp 120 --duration 600
   ```
   - Users are created once, saved to `tools/load-test/.users.json` (git-ignored) and reused.
     Firebase allows about 100 sign-ups an hour from one IP.
   - Each virtual user loops: `GET /me` → `GET /usage` → `POST /runs` → the streamed rewrite →
     `GET /runs`.
4. **Read the result.** The table gives requests, success rate, p50/p95/p99 per endpoint, and
   time to first byte of the stream. Watch Cloud Run → `api` / `apiwork` → Metrics while it
   runs: instance count, request latency, and container CPU and memory.
5. **Targets to accept:**
   - quick reads: p95 < 500 ms;
   - `POST /runs`: p95 < fake latency / 3 + 2 s;
   - stream first byte: p95 < 3 s;
   - under 1% non-2xx below the configured ceiling;
   - at the ceiling, refusals are fast 429s, not timeouts.
6. **Clean up:**
   ```sh
   node tools/load-test/run.mjs --api … --firebase-key … --cleanup
   ```
   This deletes every test account through `DELETE /me`, which exercises account deletion
   under load too.

**Measured on 2026-09-26** (staging, default ceilings, fake writer at 8 s):

| Run     | Load                                       | Result                                                                                                                                                                                       |
| ------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | 50 VUs, 5 min                              | 956 runs. Streams 99.1% ok; the 9 refusals were the per-account rewrite limit. 45 `GET /me` answered 401 during the first ~20 s of scale-out, and none after.                                |
| 2       | 50 VUs from cold, after the auth fix below | Reads 100% ok. Rewrites mostly 429: the same accounts had used their 20 rewrites for the hour. Raise the limit in staging, as above.                                                         |
| 3       | **200 VUs**, 5 min, rewrite limit raised   | **3,799 runs, 100% ok on every endpoint.** Reads p95 ≤ 243 ms. `POST /runs` p95 6.7 s. Stream first byte p95 1.5 s; whole stream p95 10.3 s. Peak **`apiWork` 34 of 40 instances**, `api` 1. |
| cleanup | 50 × `DELETE /me`                          | 100% `erased`, p50 2.7 s, each account holding about 100 documents.                                                                                                                          |

What this means:

- **In practice the default ceiling carries about 200–250 concurrent long requests,** not the
  theoretical 40 × 8 = 320, because scale-out lags demand.
- When this was tested, a person held a slot for 60–120 s at real model speed, not 8 s. The same ceiling therefore
  serves about 80–100 complete runs a minute. With the limits measured in §3.1, this ceiling binds
  before Anthropic's.
- **The run-1 401s led to a fix.** The token verifier used to answer every verification error
  with 401, and a 401 signs the person out of the app. Now only token refusals (`auth/*`) are 401. A server-side failure, such as a cold instance failing to fetch the signing keys, is
  reported and answered 5xx, and the person stays signed in. The 401s did not recur, so their
  cause is unconfirmed; if it was server-side, it will now appear in Sentry.

The fake model exercises everything except the provider. Provider behaviour at scale (latency
spread, rate limits) is covered by §3's sizing and by the `model_busy` path, which is tested in
`apps/api/src/capacity.spec.ts`.

## 6. Monitoring and alerting

```sh
tools/setup-monitoring.sh <project> <alert-email> <api-url> <work-url> \
  [billing-account-id] [monthly-budget-usd]
```

It is idempotent, needs no gcloud alpha or beta components, and creates:

| Signal                                        | Condition                            | First thing to check                                    |
| --------------------------------------------- | ------------------------------------ | ------------------------------------------------------- |
| Uptime check `api /health`, `apiWork /health` | every 5 min from 3 regions           | —                                                       |
| **API down**                                  | a check failing for 5 min            | Cloud Run revisions; the last deploy                    |
| **5xx above 5%** (per service)                | 10 min                               | Sentry. Many `model_busy` means provider capacity (§3). |
| **Near the instance ceiling** (per service)   | ≥ 80% of max for 10 min              | Raise the max (§4), within provider limits              |
| **Budget** (optional)                         | 50 / 90 / 100% of the monthly amount | Billing report by service                               |

**Set these by hand; they are not scriptable:**

- **Anthropic console → Limits:** a monthly spend limit, and email alerts on usage. The model
  bill is the one cost that is not GCP's.
- **Sentry:** an alert on a spike in `cvgs.process:account.delete` or `run.write` issues. Keep
  "Store IP addresses" and "Send default PII" off (`docs/data-protection.md`).
- **App Check**, when it is on: a log-based metric on `jsonPayload.outcome` for `[app-check]`
  lines, to watch missing and invalid tokens before switching to `enforce`.

## 7. Abuse controls

Both controls ship **off**. Turn each on in this order, or real users get locked out.

**App Check** (proves a request came from the real app):

1. Google Cloud console → Security → reCAPTCHA (Fraud Defense) → **Create key**: platform
   Website, domains `app.resumegraph.io` plus the Hosting preview domains, **checkbox challenge
   off** (App Check needs a score-based key). Then Firebase console → App Check → register the web
   app with **Fraud Defense (reCAPTCHA Enterprise)**, paste the key, and set the token TTL to
   **6 hours**.

   Cost: the Essentials tier is free up to 10,000 assessments a month, and App Check spends one
   per token. The web does not refresh tokens in the background
   (`isTokenAutoRefreshEnabled: false`), so an assessment is spent only when an active user
   needs a new token — about one per 6 hours of use. Beyond 10,000 the Premium tier is $8 a
   month up to 100,000. The corner badge is hidden; the sign-in page shows reCAPTCHA's required
   notice instead.

2. Set the GitHub variables `VITE_APP_CHECK_SITE_KEY` and `VITE_FIREBASE_APP_ID` (the web app's id, from Project settings → Your apps; without it every token exchange fails with 400) and deploy. The web now sends
   `X-Firebase-AppCheck`.
3. Set `CVGS_APP_CHECK=monitor`, deploy, and watch the `[app-check]` log lines for a few days.
   `missing` should come only from non-app clients.
4. Set `CVGS_APP_CHECK=enforce`. `/health`, `/payments/webhook` and the public `/templates` catalog (which the deploy smoke-tests without a token) stay exempt.
5. Optionally, enforce App Check on **Firebase Auth** in the console too, which blocks scripted
   sign-ups at the source.

**Content Security Policy** (the app, `app.resumegraph.io`):

1. It ships as `Content-Security-Policy-Report-Only` in `firebase.json` (`app` target): nothing is
   blocked, and every would-be violation is reported to Sentry (**Issues → filter
   `event.type:csp`**). `X-Frame-Options: SAMEORIGIN` and `Permissions-Policy` are already
   enforced; `SAMEORIGIN`, not `DENY`, because Google sign-in frames `/__/auth/iframe` from this
   origin.
2. Use the app for a week — sign-in (email and Google), tailoring, export, checkout with PayPal and
   a card — and read the reports. Each one names the directive and the blocked host: add a host
   only when it is a service the app really uses.
3. When a week passes with no reports from real use, rename the header to
   `Content-Security-Policy` (keep `report-uri`/`report-to`) and deploy.
4. Editing the inline theme script in `apps/web/index.html` changes its hash;
   `security-headers.spec.ts` fails until the new hash is in the policy.

**Dependencies:** CI fails on any **high or critical** advisory in production dependencies
(`pnpm audit --prod --audit-level=high`). Dependabot (`.github/dependabot.yml`) opens grouped
minor/patch PRs weekly and one PR per major. A vulnerable transitive package is pinned to its
patched version in `pnpm-workspace.yaml` → `overrides`; remove the pin once its parent ships the fix.

**Verified email** (stops disposable password sign-ups from drawing free allowances):

1. Set `VITE_REQUIRE_VERIFIED_EMAIL=1` and deploy the web. New password accounts get a
   verification email at sign-up, and unverified ones see a banner with **Resend** and
   **I've verified**.
2. Set `CVGS_REQUIRE_VERIFIED_EMAIL=1` and deploy the API. An unverified password account can
   read, change its language, export and delete itself; any other write or model call is
   `403 email_unverified`. Google accounts are unaffected.

## 8. Listing at scale

A run stores its own `summary`, the exact object `GET /runs` returns, and listing reads only
that field. A run without one (written before #98) is summarized and backfilled the first time
it is listed. Cover-letter listings select only their summary fields. So a library costs a few
hundred bytes per document to list, whatever the resumes weigh.

`GET /runs?limit=1..100&cursor=` pages newest first. It uses the composite index
`runs(owner_id asc, created_at desc, __name__ desc)` in `firestore.indexes.json`, deployed with
`firebase deploy --project prod --only firestore:indexes`. The library screen still loads every summary,
because its search and filters run in the browser. Move it to pages only if accounts grow to
thousands of documents.

## 9. Not covered, deliberately

- **Multi-region compute.** Firestore is already multi-region (`nam5`, US), so the data survives
  a regional outage. The functions and the renderer run in one region (`us-central1`), which
  gives roughly 99.5–99.9% availability. Serving from a second region needs the functions and
  renderer deployed there, plus a global load balancer in front: a separate decision, with its
  own cost.
- **A queue for model work.** Busy requests are refused fast with `Retry-After`. Add Cloud Tasks
  only if measured demand exceeds provider capacity for long periods.

## 10. Pre-launch checklist

- [ ] Anthropic usage tier sized for peak (§3.1); **auto-reload on**; spend limit and alerts set.
- [ ] `WORK_MAX_INSTANCES` set from §3; `VITE_API_WORK_URL` set after the first deploy (§4).
- [ ] Renderer redeployed with `RENDER_MAX_INSTANCES` sized to expected first renders.
- [ ] Composite index deployed (`firebase deploy --project prod --only firestore:indexes`).
- [ ] Load test run on staging at the target concurrency; results within §5's targets.
- [ ] `tools/setup-monitoring.sh` run, with a budget; test alert received.
- [ ] App Check through `monitor` to `enforce` (§7); verified email on.
