# Tasks — production-capacity

## 1. Core (libs/core)

- [x] 1.1 (libs/core) `ModelBusyError` + `MODEL_BUSY_RETRY_AFTER_SECONDS`, `EmailUnverifiedError`,
      `AppCheckFailedError`.
- [x] 1.2 (libs/core) `RunStore.listPageByOwner`, `RunSummaryPageSchema`, `RUN_PAGE_MAX`.

## 2. API (apps/api)

- [x] 2.1 (apps/api) Two functions (`api`, `apiWork`) over one app; instance bounds as params
      `API_MIN_INSTANCES`, `API_MAX_INSTANCES`, `WORK_MAX_INSTANCES`.
- [x] 2.2 (apps/api) Anthropic adapter: explicit `maxRetries: 2`; 429/503/529 → `ModelBusyError`.
- [x] 2.3 (apps/api) `503 model_busy` + `Retry-After` for analysis (refunded, retryable), import,
      source merges and `onError`; `model_busy` SSE error code for rewrites and letters.
- [x] 2.4 (apps/api) Run `summary` written on create and changed updates; `listByOwner` selects it
      and backfills; `listPageByOwner` with cursor; letter listing selects summary fields.
- [x] 2.5 (apps/api) `GET /runs?limit=&cursor=`; composite index in `firestore.indexes.json`.
- [x] 2.6 (apps/api) App Check middleware (`off|monitor|enforce`), `/health` and the webhook exempt.
- [x] 2.7 (apps/api) Verified-email gate on the identity resolver (`CVGS_REQUIRE_VERIFIED_EMAIL`).
- [x] 2.8 (apps/api) `CVGS_LLM=fake` load-test model (`dev/load-test-llm.ts`, samples moved to
      `dev/samples.ts`), unrefusing meter under `CVGS_LOAD_TEST=1`, both guarded in a deployed
      runtime; `/health` reports `mode: load-test`.
- [x] 2.9 (apps/api) Tests: `capacity.spec.ts` (busy analysis and stream, paging, App Check,
      email gate, fake-model run, guards), adapter busy translation, deploy options.

## 3. Web (apps/web)

- [x] 3.1 (apps/web) Long work to `VITE_API_WORK_URL` (falls back to the base URL);
      `ServiceBusyError` for `model_busy` and platform 429s; busy message in EN/ES.
- [x] 3.2 (apps/web) App Check token on every request when `VITE_APP_CHECK_SITE_KEY` is set.
- [x] 3.3 (apps/web) Verification email at sign-up; `VerifyEmailBanner` under
      `VITE_REQUIRE_VERIFIED_EMAIL=1`.
- [x] 3.4 (apps/web) Tests: `api.capacity.spec.ts`, `VerifyEmailBanner.spec.tsx`.

## 4. Operations (tools, CI)

- [x] 4.1 (tools) `RENDER_MAX_INSTANCES` in `deploy-render-service.sh` (default 20).
- [x] 4.2 (tools) `setup-monitoring.sh`: channel, uptime checks, alert policies, budget.
- [x] 4.3 (tools) `load-test/run.mjs`, refusing any non-load-test target.
- [x] 4.4 (ci) Capacity params and abuse switches written to `.env.deploy`; web variables
      `VITE_API_WORK_URL`, `VITE_APP_CHECK_SITE_KEY`, `VITE_REQUIRE_VERIFIED_EMAIL`.

## 5. Documentation

- [x] 5.1 `docs/production-capacity.md`; `apps/api/README.md` (Capacity, variables);
      `.env.deploy.example`; ROADMAP #98.
- [x] 5.2 `pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing`,
      `tsc -b apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
- [ ] 5.3 (operator) `docs/production-capacity.md` §10: set `VITE_API_WORK_URL`, size Anthropic,
      run the load test on staging, run the monitoring script, roll out App Check.
