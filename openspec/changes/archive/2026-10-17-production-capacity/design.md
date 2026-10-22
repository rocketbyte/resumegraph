# Design — production-capacity

## D1. Split by instance class, not by code

Both functions export the **same** Hono app. The split exists so a long request cannot occupy
a slot a short one needs; it is not a service boundary. Consequences:

- A route reached through the "wrong" function still works. Misrouting costs efficiency, never
  correctness, so the web can roll out before the variable exists.
- One composition root and one set of tests, with no second deploy artifact.

| Function  | Serves (by web routing)                                                                                                                                | Memory  | CPU | Concurrency | Min                     | Max (default)             | Timeout |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- | --- | ----------- | ----------------------- | ------------------------- | ------- |
| `api`     | reads, edits, library, billing, account, `/intake/job`                                                                                                 | 512 MiB | 1   | 80          | `API_MIN_INSTANCES` (1) | `API_MAX_INSTANCES` (20)  | 60 s    |
| `apiWork` | `POST /runs`, `/runs/:id/answers`, `/runs/:id/retry`, `/runs/import`, `/intake/resume`, `/career-profile/sources`, cover-letter generation, PDF export | 1 GiB   | 1   | 8           | 0                       | `WORK_MAX_INSTANCES` (40) | 600 s   |

`api`'s timeout drops to 60 s. Anything slower belongs on `apiWork`, and a hung quick request
should fail fast.

Why these numbers:

- **Concurrency 80 on `api`.** Node handles I/O-bound reads well at high concurrency, and 80 is
  the Cloud Run default.
- **Concurrency 8 on `apiWork`.** Each slot may hold a parsed 5 MB PDF, or a stream plus a
  model response. 8 × ~100 MB fits in 1 GiB with headroom.

## D2. Capacity model and backpressure

Concurrent model calls are capped by the platform, not by application code:

```
max concurrent long requests = WORK_MAX_INSTANCES × 8
```

That number is sized **below** what the Anthropic organisation can serve:

```
runs/min the provider sustains ≈ OTPM / (output tokens per run)
concurrent runs needed          ≈ runs/min × (seconds per run / 60)
```

When demand exceeds it:

- **The platform** answers 429 once every `apiWork` slot is busy.
- **The provider** answers 429/529 when the organisation's limit is hit. After
  `maxRetries: 2` (explicit), the adapter throws `ModelBusyError`.

Either way the person sees "busy, try again shortly", the allowance is refunded (analysis), and
the run stays retryable. A cross-instance semaphore was rejected: the platform cap already is
one, with no shared state to fail.

## D3. Summary projection

`toRunSummary` needs `job_spec`, `gap_report`, `answers` and `result`, so projecting at read
time means reading the whole run. Instead:

- **`create`** writes `summary` in the same `set`.
- **`update`** already reads the document after writing it. It computes the summary from that
  read and writes it only when it changed, which is one extra write for status or score
  changes and none for the editor's autosaves.
- **`listByOwner`** runs `select('summary')`. Documents without one (pre-existing runs) are
  read in full once, projected, and backfilled.

Pagination (`listPageByOwner`) orders by `created_at desc, run_id` under a composite index
`(owner_id asc, created_at desc)`. The cursor is an opaque base64 of the last item's
`created_at` and `run_id`.

## D4. App Check and verified email are staged switches

Both can lock real users out if turned on before the console side exists, so each has an
off / monitor / enforce path:

| Control        | Web switch                      | API switch                             | Needs first                                               |
| -------------- | ------------------------------- | -------------------------------------- | --------------------------------------------------------- |
| App Check      | `VITE_APP_CHECK_SITE_KEY`       | `CVGS_APP_CHECK=off\|monitor\|enforce` | reCAPTCHA Enterprise key, the app registered in App Check |
| Verified email | `VITE_REQUIRE_VERIFIED_EMAIL=1` | `CVGS_REQUIRE_VERIFIED_EMAIL=1`        | Nothing. Ship the web first so the banner exists.         |

**Rollout:**

1. Deploy the web with the key.
2. Run the API in `monitor` and watch the `[app-check]` log counts.
3. Switch to `enforce` once missing tokens come only from non-app clients.

**Exemptions:**

- **App Check** skips `/health` and `/payments/webhook`: the uptime checker and PayPal cannot
  carry a token.
- **Verified email** gates only requests that create or change data (every method but `GET`),
  with `PATCH /me` and `DELETE /me` exempt. The app's screens load their lists with `GET`, so
  an unverified person sees an empty app with the banner rather than a page of errors. They
  can still export their data or leave, and cannot draw an allowance.

## D5. Fake model for load

`createLoadTestLlm({ latencyMs })` answers each call with the first canned sample that parses
against the requested schema: job spec, gap report, tailored resume or cover letter. It waits
a latency drawn around the real call's, and emits streaming deltas at a realistic cadence.

It is guarded like dev auth: in a deployed runtime, `CVGS_LLM=fake` without `CVGS_LOAD_TEST=1`
is a misconfiguration and the API refuses to serve. Production never sets `CVGS_LOAD_TEST`.

## D6. Monitoring as code

`tools/setup-monitoring.sh <project> <email> [billing-account]` is idempotent where gcloud
allows it, and creates:

- **Uptime checks:** `/health` on `api` and `apiWork`, every 5 minutes, from three regions.
- **Alert on uptime failure:** any check failing for 5 minutes.
- **Alert on errors:** the 5xx share of Cloud Run requests above 5 % for 10 minutes, per
  service.
- **Alert on saturation:** instance count at or above 80 % of `max_instances` for 10 minutes.
- **Budget** (optional): a monthly amount, with alerts at 50/90/100 %.

Anthropic spend and rate-limit alerts are set in the Anthropic console. The doc says so, and
lists the settings.
