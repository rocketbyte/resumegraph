# @resumegraph/api

The Hono API for cv-graph-stack, deployed as **one** Cloud Functions v2 HTTPS
function (`index.ts` → `api`). The whole LangGraph pipeline runs in-process behind
these routes (added by `runs-api`). One `app` definition (`app.ts`) is served three
ways: local `serve`, the Firebase emulator, and the deployed function.

## Local development

**This is the cheapest way to run the product, and the recommended one for
personal use.** Nothing touches Google Cloud, so there is no Firebase bill, no
billing account, and no Blaze plan — the only cost is your own Anthropic tokens
(~$0.09 per completed run). Deploying is a separate decision; see
"Deploying to Firebase" below.

```bash
# Terminal 1 - API with in-process stores (no Firebase at all).
# `.env` already sets CVGS_STORE=memory and CVGS_AUTH=dev.
pnpm nx serve api            # -> http://localhost:3000/health

# Terminal 2 - the SPA.
pnpm nx serve web            # -> http://localhost:4200
```

In dev mode the SPA identifies itself with the `x-owner-id` header
(`VITE_DEV_OWNER`) instead of a Firebase ID token, so no Auth setup is needed.
The only thing you must supply is a funded `ANTHROPIC_API_KEY` in `.env`.

```bash
# Other ways to run it:

# Full stack against the Firebase emulator suite (Auth, Firestore, Storage,
# Functions, UI) — offline, no cloud project or credentials. Requires Java.
pnpm emulate                 # project: demo-cvgs; UI on :4000, functions on :5001
pnpm emulate:persist         # same, but import/export emulator state to ./.emulator-data
pnpm emulate:reset           # clear persisted emulator state
```

The Admin SDK (`firebase.ts`) auto-targets the emulators when these env vars are set
(see `.env.example`): `FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST`,
`STORAGE_EMULATOR_HOST`. With them unset it uses the runtime service account.

Tests do **not** require the emulator or Java — unit tests use fakes, so
`pnpm nx run-many -t test` is green offline.

## Two Hosting targets (#23)

Hosting serves two sites from this project:

| Target      | Site                 | Serves               | Build            |
| ----------- | -------------------- | -------------------- | ---------------- |
| `marketing` | `resume-graph-stack` | `resumegraph.io`     | `apps/marketing` |
| `app`       | `resume-graph-app`   | `app.resumegraph.io` | `apps/web`       |

`firebase deploy --project prod --only hosting:marketing` publishes a copy change without touching the product,
and `--only hosting:app` the reverse. CI builds both and deploys both.

**Operator steps, once** (a targeted deploy fails until the site exists):

```sh
firebase hosting:sites:create resume-graph-app --project prod
# then in the console: add the custom domain app.resumegraph.io to that site,
# and create the DNS record it asks for at the registrar.
```

Then add `app.resumegraph.io` under **Authentication → Settings → Authorized domains**, or sign-in
is refused there, and set the `CVGS_CORS_ORIGIN` GitHub variable to match `.env.deploy`.

## Streaming note

The writer streams over SSE. The SPA calls that endpoint on this function's
**direct URL** (`VITE_API_BASE_URL`), never through a Firebase Hosting rewrite —
Hosting caps proxied requests at 60s. `firebase.json` deliberately has no rewrite
proxying the API through Hosting.

## Protection

What stands between the internet and a bill (`api-protection`, #94):

| Guard                                                                                                                                                                        | Where                    | Answer                              |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ----------------------------------- |
| Request body limit, checked **before** the body is read: 7 MB on `POST /intake/resume` and `POST /career-profile/sources` (a 5 MB file as base64 JSON), 1 MB everywhere else | `app.ts`                 | `413 payload_too_large`             |
| Per-account hourly and daily limits on costly work that no monthly allowance bounds, counted in Firestore (`rate_limits`) so every instance agrees                           | `metering/rate-limit.ts` | `429 rate_limited` + `Retry-After`  |
| Dev auth (`CVGS_AUTH=dev`) or the memory store (`CVGS_STORE=memory`) in a deployed runtime (`K_SERVICE`/`FUNCTION_TARGET` set)                                               | `composition.ts`         | `503 service_unavailable`, reported |
| At most 20 instances (× concurrency 8)                                                                                                                                       | `main.ts`                | a hard ceiling on spend             |
| `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, HSTS, `Cache-Control: no-store`                                                                          | `app.ts`                 | on every response                   |

Default limits per account, each overridable per environment. An hour and a day are fixed windows
in UTC:

| Work                                                                                                                   | Hour | Day | Variables                                                             |
| ---------------------------------------------------------------------------------------------------------------------- | ---: | --: | --------------------------------------------------------------------- |
| Upload and text extraction                                                                                             |   30 |     | `CVGS_LIMIT_EXTRACT_PER_HOUR`                                         |
| Career profile source addition                                                                                         |   20 |  25 | `CVGS_LIMIT_SOURCE_ADD_PER_HOUR`, `CVGS_LIMIT_SOURCE_ADD_PER_DAY`     |
| Cover letter                                                                                                           |   20 |  40 | `CVGS_LIMIT_COVER_LETTER_PER_HOUR`, `CVGS_LIMIT_COVER_LETTER_PER_DAY` |
| Translation that calls the model (a saved language is free)                                                            |   20 |  25 | `CVGS_LIMIT_TRANSLATE_PER_HOUR`, `CVGS_LIMIT_TRANSLATE_PER_DAY`       |
| PDF export                                                                                                             |  120 |     | `CVGS_LIMIT_EXPORT_PER_HOUR`                                          |
| Rewrite (`POST /runs/:id/answers`, `POST /runs/:id/retry` of a rewrite)                                                |   20 |     | `CVGS_LIMIT_REWRITE_PER_HOUR`                                         |
| Writing a resume again: any writing after its first, a retry included                                                  |      |  25 | `CVGS_LIMIT_REWRITE_AGAIN_PER_DAY`                                    |
| Personal data export (`GET /me/export`)                                                                                |    5 |     | `CVGS_LIMIT_DATA_EXPORT_PER_HOUR`                                     |
| Assessment questions (`POST /assessments/prepare`, every poll included)                                                |   60 |     | `CVGS_LIMIT_ASSESSMENT_PREPARE_PER_HOUR`                              |
| Asking for an assessment's paper, which may have questions written; polling its job is free, collecting it is one more |      |  25 | `CVGS_LIMIT_ASSESSMENT_START_PER_DAY`                                 |
| Assessment grading (`POST /assessments/grade`), every request                                                          |   30 |     | `CVGS_LIMIT_ASSESSMENT_GRADE_PER_HOUR`                                |
| Assessment attempt sent for grading; resending a scored one is not one                                                 |      |  10 | `CVGS_LIMIT_ASSESSMENT_TAKE_PER_DAY`                                  |

The daily limits keep a script from abusing work a plan calls unlimited. They apply on every plan and
are **private** (`pro-300-unlimited`, #183): the figures live in `metering/rate-limit.ts` and these
variables only, never in `libs/core` (it ships to the browser), a response, or any customer copy. No
copy denies them either, and support answers truthfully if asked. A limit answers `429` with
`Retry-After`; `402` always means an allowance is spent.

**No route that calls a model is without an allowance or a daily limit.** A new one needs its limit
before it ships. Today:

| Route                                                       | Bounded by                                     |
| ----------------------------------------------------------- | ---------------------------------------------- |
| `POST /runs`, `POST /runs/unattended`, retry of an analysis | the resume allowance, drawn before the model   |
| `POST /runs/:id/answers`, the first writing                 | the allowance its analysis drew                |
| `POST /runs/:id/answers` after that, retry of a writing     | 25 a day                                       |
| `POST /runs/:id/cover-letter`, `POST /cover-letters`        | 40 a day, and the allowance where it is shared |
| `POST /runs/:id/language`, when it calls the model          | 25 a day, and the plan's translations          |
| `POST /career-profile/sources`, `POST /runs/import`         | 25 a day together, and the plan's additions    |
| `POST /assessments/prepare` (may have questions written)    | 25 papers asked for a day                      |
| `POST /assessments/grade` (calls no model)                  | 10 new attempts a day                          |

Making resumes has no daily limit: Pro's 300 may be used at any pace. The limiter **fails open**: if Firestore cannot be reached the
request is served and the outage is reported — a counter must not become an outage.

### Allowances

`PLANS` in `libs/core` states what each plan includes, and `decideReservation` is the one rule that
reads it (`pro-300-unlimited`, #183).

- **Pro limits one thing: 300 matched resumes a month.** Cover letters, translations, career profile
  additions and assessments have no monthly limit. They are still counted, so cost per account can
  be read, and the daily limits above still apply.
- **Free and Starter cover letters share the resume allowance**, as before.
- **A resume bought with a credit includes its first cover letter.** The letter is claimed on the run
  in a transaction, so two requests at once cannot both have it, and given back if writing fails.
  Another letter follows the plan's own rule.
- **`GET /usage`** reports `null` for a limit that does not exist (`translations_limit`,
  `source_additions_limit`, `cover_letters_limit`), with no remaining figure for it.

**Shared links** (`public-resume-link`, #142) are read by strangers, so they are limited per network
address instead, keyed by an HMAC of the address with `CVGS_GUEST_ADDRESS_KEY` (never stored raw):

| Public work, per address per hour                     | Default | Override                                 |
| ----------------------------------------------------- | ------: | ---------------------------------------- |
| Reading a shared resume (`GET /public/resumes/:link`) |     120 | `CVGS_LIMIT_PUBLIC_READ_PER_IP_PER_HOUR` |
| Counting a view (`POST /public/resumes/:link/views`)  |      30 | `CVGS_LIMIT_PUBLIC_VIEW_PER_IP_PER_HOUR` |

This limiter **fails closed**, like the guest limit: with no address key, or with Firestore
unreachable, a shared link answers `429` rather than serving strangers without a bound.

## Errors and Sentry

Every failure reaches Sentry, including the ones a route handles itself (`error-reporting`, #95).

- **Expected outcomes are an allowlist** in `failures.ts`: a rejected credential, a declined
  payment, payments switched off, an unsupported upload, a rate limit — plus refusals the routes
  answer directly (invalid body `400`, quota `402`). They are answered and **not** reported.
  Everything else is a failure, including any `DomainError` not on the list.
- **`onError` (`app.ts`) owns the status of every thrown error:** model output still invalid after
  repair `502 model_output_failed`, misconfiguration `503`, rate limit `429`, unsupported media
  `415`, price drift `409 price_changed`, anything else `500 internal_error`. It reports through
  `reportFailure`; the Sentry middleware only names transactions and scopes the request.
- **A failure a route handles** — an error response, an SSE `error` event, a refund — is reported
  with `deps.reportFailure(error, { process, step?, subjectId?, ownerId?, retry? })`. Tags are
  bounded scalars; never a body, an answer or model output.
- **Error responses carry `reference`**, the Sentry event id, which a candidate can quote.
- **No swallowed errors.** A follow-up write that fails (marking a run failed, a refund, a degraded
  read) is reported, never `.catch(() => undefined)`.

Without a DSN, `reportFailure` logs to the console and returns no reference; nothing else changes.

## Failed processes and retry

Every reported failure of a retryable process is also **recorded** in Firestore
(`process_failures`, `process-failure-audit`, #96), by the same `reportFailure` call — a failure
cannot be reported without being audited, or the reverse.

| Process                 | Subject                   | Retry                                                             |
| ----------------------- | ------------------------- | ----------------------------------------------------------------- |
| `run.analyze`           | run id                    | `server` — `POST /runs/:id/retry`                                 |
| `run.write`             | run id                    | `server` — `POST /runs/:id/retry`; `resend` for a finished resume |
| `run.import`            | —                         | `resend` — the app sends the text again                           |
| `cover_letter.generate` | run id, when there is one | `resend`                                                          |
| `profile.source_add`    | stored upload             | `resend`                                                          |
| `intake.extract`        | stored upload             | `resend`                                                          |
| `export.pdf`            | run or letter id          | `resend`                                                          |
| `payment.webhook`       | —                         | `provider` — PayPal redelivers a non-2xx                          |
| `payment.reconcile`     | provider subscription id  | `server` — `paymentReconcileSweep`, 6-hourly                      |
| `account.delete`        | — (owner is the account)  | `server` — `accountDeletionSweep`, hourly                         |
| `run.translate`         | run id                    | `resend` — the app offers the language again                      |
| `guest.claim`           | — (owner is the account)  | `resend` — the app holds the guest token                          |
| `guest.expire`          | guest uid                 | `server` — `guestExpirySweep`, hourly                             |
| `assessment.prepare`    | topic hash                | `resend` — the page offers Try again                              |
| `assessment.grade`      | topic hash                | `resend` — the take keeps its answers                             |
| `calendar.pull`         | the account uid           | `server` — `calendarSyncSweep`, 15-minutely                       |
| `calendar.push`         | sync job id               | `server` — `calendarSyncSweep`, 15-minutely                       |

A record holds the account uid, process, step, subject, error class and code, attempt number,
Sentry event id, and timestamps. **Never the error message** (third-party messages can quote a
resume) and never any input. Records expire after **30 days** (`expires_ttl`, Firestore TTL; reads
ignore expired ones too), and are keyed by uid for account deletion.

`POST /runs/:id/retry` resumes a `failed` run from the step that failed, using only what the run
stores:

- **Analysis failed** → analyzed again. Draws the allowance again; the failed attempt's was
  refunded, so a success costs exactly one. Answered like `POST /runs`.
- **Rewrite failed** → rewritten from every stored answer, streamed like `POST /runs/:id/answers`.
  Draws nothing (the allowance was spent at analysis); counts against the rewrite limit.
- Any other status → `409 not_failed`.

On success the run's open records for that step are marked `resolved_at`. `GET /runs/:id` of a
failed run carries `failure: { step, reference }`, and a failed analysis answers with its `run_id`
so the app can retry it. In the app, a failed run's "Try again" (library card, list row, error
screens) goes through `useRun.resume`, which retries instead of refusing.

To investigate a failure: find the run's records in `process_failures`, then open the Sentry event
named by `sentry_event_id` for the stack.

## Skills assessments

Questions and grading come from **Synapset** (`adapters/synapset-assessments.ts`, #146), server
to server: `SYNAPSET_URL` (plain config, `.env.deploy`) and `SYNAPSET_API_KEY` (Secret Manager,
bound in `main.ts`). The browser never sees the key. Synapset receives the topic name, a fixed
brief per kind of skill (`ASSESSMENT_BRIEFS`), the language chosen, counts, the cursor and the attempt
number; when grading, the chosen option numbers. It never receives a resume, a name or an
account id.

Each topic has a pool of up to 100 questions on Synapset (#148), shared by every account.
Twenty-one are served per take, and nothing is asked of Synapset until the candidate presses Start, so opening
a topic costs nothing. Synapset writes a small chunk only when a cursor reaches the end of what
exists. The candidate picks the language, and each language has its own pool. The account's cursor per
language lives on its result, and only grading moves it, so a reload keeps the same paper and a retake gets new questions with two to four earlier ones mixed
in. A spent pool is drawn at random. How long questions live and the ceiling are Synapset's
configuration, not ours.

A take is metered as `assessment` (#149): Free holds a one-time grant of three, Pro and the retired
Starter are unlimited (at most ten new attempts a day), and purchased credits never pay for one. The unit is drawn when grading
starts and released if grading fails, and an attempt already scored draws nothing when resent, so
an abandoned paper costs nothing. `prepare` answers `402 quota_exceeded` once the grant is spent.

Questions Synapset has not written yet answer `202` with a job; the page polls `prepare` with that
`job_id` (6–30 s apart, at most 3 minutes). Unset config answers `503 assessments_unavailable` on
`/assessments` only. Results (`assessment_results`) hold scores and the cursors, never answers, and are erased
with the account.

## Translation

A finished resume can be switched to another language from its preview (`resume-translation`,
#100). `GET /runs/:id/languages` reports each language's standing (`current`, `saved`,
`outdated`); `POST /runs/:id/language { language }` makes that language the main resume — what
the preview, editor and export show — keeping template, style and spacing.

- **Versions.** Every language a resume has been in is kept in `resume_versions`
  (`{run}__{language}`) with a content hash and a **lineage** — the content state it translates.
  Switching to a version of the current lineage is free: no model call, no allowance. An edit
  in any language starts a new lineage, so the others show `outdated` and are regenerated when
  chosen.
- **Cost.** Only translatable text is sent — never names, contact details, URLs, employers,
  schools, dates or technologies — deduplicated, as a flat list; the output is the translations
  alone. Translation memory reuses every earlier string in either direction, so after one edited
  bullet only that bullet is sent.
- **Metered** on its own allowance, `translation` (Free 2 once, Starter 50 a month, Pro no monthly limit), never
  the tailoring one or credits; refunded when the call fails. `402` with
  `allowance: "translations"` when spent; `503 model_busy` when the provider is at capacity.
- **Deleted** with the run and the account; included in `GET /me/export`.
- **Tested on Firestore itself** as well as in memory: `pnpm nx run api:test-firestore` runs
  `*.firestore.spec.ts` against the emulator (needs Java 21+). The in-memory stores forgive what
  Firestore refuses — an array inside an array, deep-merged updates — and once hid a bug that
  failed every version save in production; the in-memory version store now refuses that shape
  too.

## Capacity

The API deploys as **two functions serving the same app** (`production-capacity`, #98): `api`
for quick requests (concurrency 80, one warm instance) and `apiWork` for model calls,
extraction and rendering (1 GiB, concurrency 8). The web sends long work to
`VITE_API_WORK_URL`. Instance bounds are deploy params (`API_MIN_INSTANCES`,
`API_MAX_INSTANCES`, `WORK_MAX_INSTANCES`); the CLI refuses a non-interactive deploy without
them, so CI always writes them.

- A provider still at capacity after the SDK's two retries is `ModelBusyError` →
  `503 { error: "model_busy" }` with `Retry-After: 30`; a rewrite stream ends with
  `event: error / data: model_busy`. The app says "busy", not "failed".
- `GET /runs` reads each run's stored `summary`, never the document; `?limit=&cursor=` pages.
- `CVGS_LLM=fake` + `CVGS_LOAD_TEST=1` turn a **staging** deployment into a load-test target
  (canned model, allowances never refuse); either alone refuses to serve in a deployed runtime.
- App Check (`CVGS_APP_CHECK`) and verified email (`CVGS_REQUIRE_VERIFIED_EMAIL`) are off until
  switched on.

Sizing, load testing (`tools/load-test/run.mjs`), monitoring (`tools/setup-monitoring.sh`) and
the pre-launch checklist: [`docs/production-capacity.md`](../../docs/production-capacity.md).

## Retention, deletion and the data export

What is kept, for how long and why is declared once, in `DATA_INVENTORY`
(`libs/core/src/lib/retention.ts`), and explained in [`docs/data-protection.md`](../../docs/data-protection.md).
`retention.spec.ts` fails for a Firestore collection or storage prefix the inventory does not
declare, and for a TTL policy in `firestore.indexes.json` that does not match it.

- **Uploads are not stored.** `/intake/resume` and `/career-profile/sources` read the bytes in
  memory; an extraction failure is audited as `upload:<id>`.
- **Rendered PDFs** live under `exports/{owner}/{run or letter id}/`, expire after 30 days by
  bucket lifecycle, and are deleted with the document they came from.
- **`GET /me/export`** — everything held about the caller, as one JSON attachment
  (`PersonalDataExportSchema`), never stored or cached.
- **`DELETE /me`** — requires a sign-in under 5 minutes old (`403 reauthentication_required`
  otherwise). Suspends the identity, cancels a live subscription, erases every store the
  inventory marks `erase`, stamps a 10-year TTL on the financial records it keeps, and deletes the
  identity: `200 { status: "erased" }`. A failed step answers `202 { status: "scheduled",
reference }` and is retried by **`accountDeletionSweep`** (a second, scheduled function), which
  also makes the final pass 65 minutes later, once every earlier ID token has expired. Progress is
  in `account_deletions/{uid}` — ids, timestamps and counts only.

A new store that holds account data is added to the inventory first; the eraser table in
`composition.ts` then refuses to compile until it says how to erase it.

## Model calls

**What each step sends is in one file**, `libs/agents/src/lib/ai-steps.ts`: its prompt, model,
reasoning, effort, output limit, fallback and correction messages. No environment variable changes
any of it. Why each step has the model it has is in
[`docs/ai-efficiency.md`](../../docs/ai-efficiency.md).

```bash
pnpm nx run api:ai-prompts                 # exactly what every step sends; free
pnpm nx run api:ai-prompts -- writer       # one step
```

All model calls go through one adapter, `adapters/anthropic-llm.ts` (`LlmPort`). Rules it keeps
(`llm-call-hygiene` #92, `shared-prompt-cache` #93, `ai-cost-and-speed` #180):

- **Native structured outputs** (`withStructuredOutput(schema, { method: 'jsonSchema' })`), so a
  malformed shape is prevented, not repaired at full price. Constraints JSON schema cannot carry
  reach the model as field descriptions and are still enforced by Zod.
- **The adapter parses the raw response itself.** LangChain replaces a value that fails Zod with
  `null`, which would hand the repair loop nothing to show the model.
- **Reasoning and effort are always sent**, from the step's configuration. Haiku 5.5 and Sonnet 5
  reason when it is left out, so a model's default would silently add reasoning tokens.
- **Three attempts, the last on the step's fallback model.** A refusal goes to the fallback at
  once. A response stopped at `max_tokens` raises `LlmIncompleteOutputError` and is never repeated:
  a retry at the same limit pays for the same truncation.
- **The writer and the letter stream.** Text is sent on about ten times a second and the complete
  answer is validated as before. When a draft is rejected, the stream sends `restart` and the app
  clears what it showed.
- **Two cache breakpoints, 5-minute lifetime:** the system block (system prompt and output schema,
  the same for every user, so one user's call warms the next), and the resume in the steps with
  `cacheInput: true`. The end of the request is not cached: that pays only when about one call in
  four is corrected. Haiku 5.5 caches from 512 tokens, Sonnet 5 from 1,024.

**What a step cost is logged as `[usage]`** (`usage-log.ts`), one line per step: the run (or the
account when there is no run), `node`, `outcome` (`ok` or `failed`), `model`, `attempts`,
`duration_ms`, and the input, output, cache-read and cache-write tokens. The tokens are the sum of
every attempt. A step that fails is logged too, because the provider billed it.

**Before changing a prompt, a model or a setting, measure it** with `pnpm nx run api:ai-benchmark`.
It calls paid models, so start with `--dry-run`: see
[`docs/ai-benchmark/README.md`](../../docs/ai-benchmark/README.md).

## Payment notifications

PayPal notifies `POST /payments/webhook`; every event is applied once, in one Firestore
transaction with its effects (`payments/state.ts`). The webhook is only one of three ways an event
arrives: the buyer's return and in-app cancellation apply it at once, and
`paymentReconcileSweep` (every 6 hours) re-reads every subscription PayPal may still bill, with its
completed payments, so a lost notification is recorded within one sweep.

- **Subscribe the webhook to every event the API handles** (`PAYPAL_WEBHOOK_EVENTS` in
  `adapters/paypal/payments.ts`), with the PayPal secrets in the environment:

  ```
  pnpm nx run api:sync-payment-webhook -- --url <api base url> --dry-run   # then without --dry-run
  pnpm nx run api:sync-payment-webhook -- --url <api base url> --check     # exit 1 on a gap
  ```

  A created webhook has a new id: set it as the `PAYPAL_WEBHOOK_ID` secret.

- **The sweep reports a gap** (`payment.reconcile`, step `notification_setup:<n>`) when the
  registered webhook is missing an event type or `PAYPAL_WEBHOOK_ID` is not registered.
- **A subscription that cannot be reconciled is reported**, every sweep (`unknown_to_provider`,
  `owner_mismatch`): a record from another PayPal environment, or another account's.
- **Alerts** (`tools/setup-monitoring.sh`): a failed scheduled job, a sweep that logged an error,
  and the payment sweep not finishing for 13 hours, beside the uptime and 5xx alerts.
- **A notification that cannot be applied is reported, never dropped**
  (`UnmappedPaymentNotificationError`). An unknown provider plan answers 500 so PayPal redelivers
  it once configuration is fixed; one with no account reference is acknowledged.

## Google Calendar

`google-calendar-sync` (#177) keeps an owner's interviews and their main Google calendar in step.
It is **off while `GOOGLE_CALENDAR_CLIENT_ID` is empty**: `GET /calendar/google` answers
`unavailable` and the app shows nothing of it.

**Setup**, once per environment:

1. In the Google Cloud console, enable the **Google Calendar API** and create an **OAuth client**
   of type _Web application_. Use a client of its own, not the one Firebase sign-in uses.
2. Give it the redirect address `<CVGS_APP_URL>/calendar/google/return`, exactly.
3. On the consent screen, add the scope `https://www.googleapis.com/auth/calendar.events.owned`
   and the privacy policy's address. While the screen is in _Testing_, only listed test users can
   connect and their access ends after 7 days; anyone else needs Google's verification.
4. Set the values:

| Name                            | Where          | What                                                                  |
| ------------------------------- | -------------- | --------------------------------------------------------------------- |
| `GOOGLE_CALENDAR_CLIENT_ID`     | `.env.deploy`  | the client's public id; empty turns the feature off                   |
| `GOOGLE_CALENDAR_WEBHOOK_URL`   | `.env.deploy`  | the `api` function's address plus `/webhooks/google-calendar` (https) |
| `GOOGLE_CALENDAR_CLIENT_SECRET` | Secret Manager | the client's secret                                                   |
| `CALENDAR_TOKEN_KEY`            | Secret Manager | `1:` and the output of `openssl rand -base64 32`                      |
| `CVGS_APP_URL`                  | `.env.deploy`  | already set; the return address is built from it                      |

The two secrets are bound to the functions, so **they must exist before a deploy** even while the
feature is off. Put any value in them until the client exists.

**How it runs.** Google's notification, opening the app after five minutes, and **Sync now** each
read what changed. `calendarSyncSweep` runs every 15 minutes: it sends changes that failed, renews
notification channels before they expire, and reads any calendar not read for six hours. Without a
webhook address everything still works, only later. A change to a round is queued in the same
transaction that saves it (`calendar_sync_jobs`), so saving never waits for Google.

**TTL.** `calendar_suggestions` expires by the Firestore policy on `expires_ttl` in
`firestore.indexes.json`, seven days after each event ends. It is applied with the indexes.

**Replacing the key.** `CALENDAR_TOKEN_KEY` is a comma-separated list of `version:key`: the first
encrypts, the rest only decrypt. To replace it, put a new version first (`2:<new>,1:<old>`) and
deploy; each connection is encrypted again the next time it syncs. Once every connection has
synced (a day is ample), remove the old one. Removing it earlier makes the remaining owners
reconnect.

**Access withdrawn.** When Google refuses the stored access, the connection becomes
`needs_reconnect`, nothing more is sent for that account, and the app asks the owner to reconnect.
That is an expected outcome, not a failure.

## Deploying to Firebase

**First deploy only** — store the credentials in Secret Manager and write the non-secret config:

```sh
tools/apply-data-retention.sh <project-id> <bucket>   # bucket lifecycle + Firestore PITR (#28)
firebase functions:secrets:set ANTHROPIC_API_KEY
firebase functions:secrets:set STRIPE_SECRET_KEY        # only if billing is enabled
firebase functions:secrets:set SYNAPSET_API_KEY         # skills assessments (#146)
firebase functions:secrets:set GOOGLE_CALENDAR_CLIENT_SECRET  # "Google Calendar" below; required even while it is off
firebase functions:secrets:set CALENDAR_TOKEN_KEY             # the same
cp apps/api/.env.deploy.example apps/api/.env.deploy    # then set CVGS_CORS_ORIGIN
```

Secrets and non-secret config travel different paths on purpose. Secrets are bound to the
function (`secrets: [...]` in `main.ts`) and delivered from Secret Manager at runtime. Everything
else lives in `apps/api/.env.deploy`, which `nx run api:package` copies into the artifact as
`dist/.env` — it cannot be committed inside `dist/`, because that directory is regenerated on
every build.

```sh
pnpm nx run api:package     # prune + workspace_modules + .env  (the predeploy hook runs this)
pnpm nx build web
firebase deploy --project prod
```

`firebase deploy --project prod` also applies `firestore.indexes.json`, which declares the **TTL policies** for
`rate_limits` (`expires_at`) and `process_failures` (`expires_ttl`). Until they exist nothing in
those collections is deleted and the 30-day retention of failure records is not enforced. To apply
them alone: `firebase deploy --project prod --only firestore:indexes`.

`CVGS_CORS_ORIGIN` is required outside dev. Without it the API refuses to serve a wildcard
origin and the SPA cannot reach it; the error names the variable in the function logs.

It takes a **comma-separated list**, because the app answers on more than one origin:

```
CVGS_CORS_ORIGIN=https://app.resumegraph.io,https://resume-graph-app.web.app
```

Note which origins these are. Since #23 the apex (`resumegraph.io`) serves the **marketing site**,
which never calls the API; the SPA lives at `app.resumegraph.io`, on its own Hosting site.

Keep the `web.app` site listed even after a custom domain becomes primary — preview-channel access
is derived from a Hosting-style entry, so dropping it silently cuts every PR preview off from the
API. A request is served when it matches any entry (trailing-dot FQDNs included) or a preview
channel of a listed Hosting site; anything else gets no allow-origin.

**A custom domain also needs Firebase Auth's permission**: add it under **Authentication →
Settings → Authorized domains**, or sign-in is refused there. The list takes no wildcards.

Point the SPA at the function's **direct URL** (`VITE_API_BASE_URL`), never a Hosting rewrite —
Hosting caps proxied requests at 60s and a rewrite that needs its fallback can come close.

### Continuous deployment (GitHub Actions)

`.github/workflows/ci.yml` deploys automatically on every push to `main`, but **only after** the
`main` job (lint/typecheck/test/build) is green. Since #23 the two surfaces deploy **independently**:

| Job                | Deploys                                             | Runs when                                                                  |
| ------------------ | --------------------------------------------------- | -------------------------------------------------------------------------- |
| `deploy`           | `hosting:app` + functions + Firestore/Storage rules | `apps/web`, `apps/api`, `libs/*`, rules, or hosting config changed         |
| `deploy-marketing` | `hosting:marketing`                                 | `apps/marketing`, `libs/core`, `libs/ui-tokens`, or hosting config changed |
| `release`          | the release manifest, tag and GitHub Release        | every production run that deployed something (see "Releases and rollback") |

A `changes` job computes that from the pushed diff. `libs/core` triggers both — it is the domain
for the app and the plan catalog the marketing page's pricing is generated from. When the range
cannot be resolved (first push, force-push, manual run) **both** deploy: a skipped deploy is a
silent outage, a redundant one is only slow. `workflow_dispatch` forces both.

Neither job can publish the other's surface — each passes an explicit `--only`. A broken landing
page cannot block a product deploy, and a copy edit never rebuilds the API artifact. Concurrent
prod deploys are serialized per surface, and both use a `production` GitHub Environment, so you can
require a manual approval or restrict them to `main` in repo settings.

**One-time setup** — in **Settings → Secrets and variables → Actions**:

| Kind     | Name                                                                | Value                                                                                         |
| -------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Secret   | `FIREBASE_SERVICE_ACCOUNT`                                          | JSON key of a deploy service account (below)                                                  |
| Variable | `VITE_API_BASE_URL`                                                 | the function's direct URL (e.g. the Cloud Run URL)                                            |
| Variable | `VITE_FIREBASE_API_KEY`                                             | Firebase web API key (public client value)                                                    |
| Variable | `VITE_FIREBASE_AUTH_DOMAIN`                                         | the host serving the SPA, e.g. `app.resumegraph.io` (see below)                               |
| Variable | `VITE_FIREBASE_PROJECT_ID`                                          | `resume-graph-stack`                                                                          |
| Variable | `CVGS_CORS_ORIGIN`                                                  | comma-separated origins, e.g. `https://app.resumegraph.io,https://resume-graph-app.web.app`   |
| Variable | `MARKETING_APP_URL`                                                 | optional — where the marketing CTAs point (default `https://app.resumegraph.io`)              |
| Variable | `VITE_API_WORK_URL`                                                 | optional — `apiWork`'s direct URL; set after its first deploy (#98). Unset sends all to `api` |
| Variable | `API_MIN_INSTANCES` / `API_MAX_INSTANCES` / `WORK_MAX_INSTANCES`    | optional — capacity (defaults 1 / 20 / 40); see `docs/production-capacity.md`                 |
| Variable | `CVGS_APP_CHECK`, `VITE_APP_CHECK_SITE_KEY`, `VITE_FIREBASE_APP_ID` | optional — App Check (`off` by default); rollout in `docs/production-capacity.md` §7          |
| Variable | `CVGS_REQUIRE_VERIFIED_EMAIL`, `VITE_REQUIRE_VERIFIED_EMAIL`        | optional — `1` requires password accounts to verify their email before writing                |

**`VITE_FIREBASE_AUTH_DOMAIN`** is the domain Google shows during sign-in, so it is user-facing,
not just plumbing. Point it at the host that serves the SPA (`app.resumegraph.io`) rather than
`<project>.firebaseapp.com`: the popup host then matches the address bar the user is already
looking at, and it is same-site with the app, which `firebaseapp.com` is not. Whatever host you
choose must be a Firebase Hosting site **of this project** — Hosting serves the `/__/auth/*`
handler on the reserved path — and must appear both in Auth → Settings → Authorized domains and
on the OAuth client's JavaScript origins + redirect URIs (`https://<host>/__/auth/handler`).

Prefer the app's own subdomain over the apex: the apex serves the _marketing_ site, so pointing
auth there would break sign-in the day marketing moves off Firebase Hosting.

The headline on the consent screen ("continue to …") is separate — it comes from the OAuth
consent screen's app name (Firebase Console → Authentication → Sign-in method → Google →
public-facing name), not from this variable.

**Observability (#24)** — all optional. Every one of these may be left unset: with no DSN the SDK
is never initialized, each wrapper degrades to a plain call, and the app runs exactly as it did
before. An unset DSN produces a CI warning, never a failed deploy — being unable to ship a fix
because telemetry is misconfigured is worse than shipping without telemetry.

| Kind     | Name                             | Value                                                                                                                                              |
| -------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Variable | `CVGS_SENTRY_DSN`                | DSN of the **API** Sentry project                                                                                                                  |
| Variable | `VITE_SENTRY_DSN`                | DSN of the **SPA** Sentry project                                                                                                                  |
| Variable | `CVGS_SENTRY_TRACES_SAMPLE_RATE` | optional — overrides the per-environment default (production `0.1`, else `1.0`). Cheap reads only: billable run requests are always traced in full |
| Variable | `VITE_SENTRY_TRACES_SAMPLE_RATE` | optional — the same dial for the SPA                                                                                                               |
| Variable | `SENTRY_ORG` / `SENTRY_PROJECT`  | for browser source-map upload                                                                                                                      |
| Secret   | `SENTRY_AUTH_TOKEN`              | source-map upload token — the **only** secret here; DSNs are public by construction                                                                |

**Environments are set by the workflow, not configured.** The `deploy` job (main only) writes
`production`; the `preview` job writes `development`. That is the whole of "prod vs non-prod": a
preview channel is unmerged UI talking to the deployed API, so its errors are real but are not the
product, and recording them as production would put branch noise in the data someone reads during
an incident. The release on both surfaces is the commit SHA.

Two Sentry projects rather than one, because the two surfaces fail differently and a browser
project needs source maps a Node project does not.

And once, from a machine already authenticated to the project, set the runtime **secrets** (they
live in Secret Manager, not in CI — CI never sees them):

```sh
firebase functions:secrets:set ANTHROPIC_API_KEY
firebase functions:secrets:set STRIPE_SECRET_KEY   # only if billing is enabled
```

**Deploy service account.** Create one and download a JSON key into `FIREBASE_SERVICE_ACCOUNT`:

```sh
PROJECT=resume-graph-stack
gcloud iam service-accounts create gh-deployer --project "$PROJECT" \
  --display-name "GitHub Actions deployer"
SA="gh-deployer@${PROJECT}.iam.gserviceaccount.com"
for ROLE in \
  roles/firebasehosting.admin \
  roles/cloudfunctions.admin \
  roles/run.admin \
  roles/cloudbuild.builds.editor \
  roles/artifactregistry.admin \
  roles/datastore.owner \
  roles/firebaserules.admin \
  roles/serviceusage.serviceUsageConsumer \
  roles/iam.serviceAccountUser \
  roles/cloudscheduler.admin \
  roles/secretmanager.admin ; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member "serviceAccount:${SA}" --role "$ROLE"
done
gcloud iam service-accounts keys create key.json --iam-account "$SA"   # paste key.json into the secret, then delete it
```

The `iam.serviceAccountUser` role lets the deployer act as the Functions runtime service account;
`secretmanager.admin` lets `firebase deploy --project prod` grant that runtime account access to the bound
secrets; `cloudscheduler.admin` lets it create the job behind `accountDeletionSweep` (#28). The
deployer cannot enable APIs, so a project owner enables Cloud Scheduler once:
`gcloud services enable cloudscheduler.googleapis.com --project "$PROJECT"`. (For a keyless setup, use Workload Identity Federation with
`google-github-actions/auth` instead of a JSON key — same roles.)

**Pull-request previews.** The `preview` job deploys the SPA to an ephemeral Firebase Hosting
**preview channel** (`pr-<number>`, auto-expiring after 7 days) and comments the temporary URL on
the PR — reusing the same `FIREBASE_SERVICE_ACCOUNT` secret and `VITE_*` variables. It runs only
on same-repo PRs, since fork PRs cannot read repository secrets. Previews are **hosting only**:
the API is not redeployed, so a PR that changes `apps/api` is previewed against the API already
in production.

The API accepts preview channels of the same Hosting site: for each `web.app` /
`firebaseapp.com` entry in `CVGS_CORS_ORIGIN`, `<site>--<channel>-<hash>` on that apex passes CORS
too (`apps/api/src/app.ts`). A custom-domain entry contributes no preview pattern of its own — so
keep the Hosting site in the list, and previews keep working alongside it.

Two things previews still need, per preview URL:

- **Sign-in.** Firebase Auth trusts only its authorized domains, and the list takes no
  wildcards. Add the channel domain under **Authentication → Settings → Authorized domains**.
- **A deliberate choice about data.** `VITE_API_BASE_URL` points at the deployed API, so a
  preview reads and writes **production** Firestore. Until `pii-retention-deletion` (#19) ships
  there is no delete path for what a preview session stores — don't exercise resume intake or
  interview flows from a preview against prod.

> **Note.** Deploying stores resume text and interview answers with **no retention TTL and no
> delete path** until `pii-retention-deletion` (#19) ships. The metering gate (#8) is what stands
> between the deployed billable endpoints and unbounded spend.

### Staging (load testing)

A second project, **`resume-graph-stack-staging`**, runs the same API with the canned model
(`CVGS_LLM=fake`, `CVGS_LOAD_TEST=1`): no Anthropic calls, allowances that never refuse, and
`/health` reporting `mode: "load-test"`. It exists to load-test and to try deploy changes before
production. CI does **not** deploy to it; it is updated by hand.

|                                                  |                                                                                |
| ------------------------------------------------ | ------------------------------------------------------------------------------ |
| `api`                                            | `https://api-7yeus72tqa-uc.a.run.app`                                          |
| `apiWork`                                        | `https://apiwork-7yeus72tqa-uc.a.run.app`                                      |
| Web API key (public; for the load-test sign-ups) | `AIzaSyDeo7IwU_rtMbLoPo9NJtJa03Nz3otwvro`                                      |
| Firestore / bucket                               | `nam5` / `resume-graph-stack-staging-files`                                    |
| Secrets                                          | placeholders — the fake model never reads them, and payments stay unconfigured |

Idle it costs next to nothing (`API_MIN_INSTANCES=0`; the hourly deletion sweep is the only
scheduled work). **Deploy to it** with Node 22, putting these values in `apps/api/.env.deploy`
for the deploy only and restoring the production file afterwards:

```sh
nvm use 22
cp -p apps/api/.env.deploy /tmp/env.deploy.prod
cat > apps/api/.env.deploy <<'ENV'
CVGS_CORS_ORIGIN=https://resume-graph-stack-staging.web.app
CVGS_RESUME_BUCKET=resume-graph-stack-staging-files
CVGS_LLM=fake
CVGS_LOAD_TEST=1
CVGS_FAKE_LLM_LATENCY_MS=8000
API_MIN_INSTANCES=0
API_MAX_INSTANCES=20
WORK_MAX_INSTANCES=40
CVGS_LIMIT_REWRITE_PER_HOUR=100000
ENV
FUNCTIONS_DISCOVERY_TIMEOUT=60 pnpm exec firebase deploy --project prod --only functions,firestore \
  --project resume-graph-stack-staging --non-interactive --force
cp -p /tmp/env.deploy.prod apps/api/.env.deploy
```

Then load-test and clean up (`docs/production-capacity.md` §5 has the method, the targets, and
the results measured on 2026-09-26):

```sh
node tools/load-test/run.mjs --api https://api-7yeus72tqa-uc.a.run.app \
  --work https://apiwork-7yeus72tqa-uc.a.run.app \
  --firebase-key AIzaSyDeo7IwU_rtMbLoPo9NJtJa03Nz3otwvro --users 50 --vus 200 --ramp 60 --duration 300
node tools/load-test/run.mjs --api https://api-7yeus72tqa-uc.a.run.app \
  --firebase-key AIzaSyDeo7IwU_rtMbLoPo9NJtJa03Nz3otwvro --users 50 --cleanup
```

### Releases and rollback

Every production deploy is a release named `vYYYY.MM.DD.N` (UTC date, per-day counter;
`release-versioning`, #120). The `release` job in `ci.yml` records what is live — both Hosting
sites, every API revision (`api`, `apiwork`, both sweeps), both rulesets, the render digest — as a
manifest in `gs://resume-graph-stack-releases/manifests/<release>.json`, points `current.json` at
it, then tags the commit and publishes a GitHub Release carrying the manifest. Surfaces a run did not
deploy are recorded too, attributed to the release that did, so any release can be restored whole.

Which release is serving: `curl <api>/health` → `release`, `<meta name="cvgs-release">` in the
SPA, the Hosting release message, or `current.json`.

**Roll back** with **Actions → Rollback → Run workflow**. The release defaults to `previous` — the
one before the live one; asking again goes one further back — so the button needs only a reason.
Choose what to restore (`all`, `app`, `marketing`); `dry_run` is on by default — it checks every
artifact still exists and prints the plan, changing nothing; run again with it off to apply. Every
GitHub Release links to the workflow and gives the `gh workflow run` command that restores it, and
each deploy's run summary links to the button. A real run restores the SPA and marketing Hosting versions
first, then every API service's traffic, then the rulesets; verifies each and `/health`; records the
event under `events/`; and **freezes production deploys**. It takes about a minute and rebuilds
nothing. It refuses to start while a CI run on `main` is in progress.

While frozen, every production deploy job fails before deploying and names the freeze. Once the fix
is merged, lift it by dispatching **CI** with `lift_freeze: true`. Every functions deploy then routes
each API service back to its newest revision: a rollback pins traffic to a revision, and
`firebase deploy --project prod` leaves that pin in place — it reports success while the new revision serves
nothing (confirmed on staging).

**How far back, in place:** the live release and the **five before it** (production only). A Cloud
Run revision can only serve again while its container image exists, and Firebase installs a cleanup
rule on `gcf-artifacts` that deletes function images after a day. A second rule,
`keep-last-6-function-images`, keeps the six newest images of each function (live + five), and
anything older still goes after a day. The rollback's preflight checks each image, not just the
revision, so an older target is refused before anything changes. Every production release warns if
the keep rule has gone missing (a CLI that rewrites the policies would drop it); restore both rules
with `gcloud artifacts repositories set-cleanup-policies gcf-artifacts --location us-central1
--policy=<file> --no-dry-run`. The command **replaces** all rules, so the file must list Firebase's
`firebase-functions-cleanup` (Delete, `olderThan: 86400s`, `tagState: ANY`) and the keep rule
(Keep, `mostRecentVersions`, prefix `resume--graph--stack__us--central1__`, `keepCount: 6`).
Hosting versions and rulesets are kept by Firebase indefinitely.

**When a release cannot be restored in place** (the rollback names the missing artifact), dispatch
**CI** with `ref: <release>`: it checks and deploys that commit as a new release.

**Without GitHub Actions**, from a machine with access to the project:

```sh
node tools/release/release.mjs rollback --env prod --to v2026.10.13.1 --reason "…" --dry-run
node tools/release/release.mjs rollback --env prod --to v2026.10.13.1 --reason "…"
node tools/release/release.mjs unfreeze --env prod     # once the fix is out
```

**What a rollback does not undo:** documents written by the newer release, secrets, Firestore
indexes, the render service image (its digest is in the manifest), and functions the target release
did not have (they keep serving their current revision). That is why every release follows these
rules:

- The API serves the previous release's SPA — open tabs already depend on this.
- Stored data changes expand, then contract: a release may not depend on a field it adds being
  present, and stops writing a field only after a release has stopped reading it.
- Security rules and indexes change additively; a removal is its own release.
- Stored documents are parsed tolerantly — an unknown field is dropped, never rejected
  (`schemas.spec.ts` holds the stored run to this).

`--env staging` targets `resume-graph-stack-staging` (bucket `resume-graph-stack-staging-releases`);
the flow was proven there end to end before production adopted it.

### Emulator and Java

`firebase-tools` 15.x requires **JDK 21+**. If `java -version` reports older, point the emulator
at a newer JDK explicitly:

```sh
JAVA_HOME=/Library/Java/JavaVirtualMachines/jdk-22.jdk/Contents/Home pnpm emulate
```

Run the API against the suite with the real adapters — omit `CVGS_STORE=memory`, or the
Firestore and Cloud Storage adapters are swapped out for in-memory fakes and nothing is proven:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 \
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
STORAGE_EMULATOR_HOST=http://127.0.0.1:9199 \
GOOGLE_CLOUD_PROJECT=demo-cvgs CVGS_AUTH=dev \
node apps/api/dist/main.js
```
