# process-failure-audit — Tasks

## 1. Core

- [x] 1.1 `libs/core`: `FailureRecordSchema`, process and retry enums, `FailureLog` port
      (`record`, `latestOpen(owner, process[], subject)`, `resolve(owner, process, subject)`).
- [x] 1.2 `libs/core`: `failure` on `RunViewSchema`; `RetryRunResponse`.

## 2. API

- [x] 2.1 `apps/api`: Firestore and in-memory `FailureLog`; `expires_at` TTL override.
- [x] 2.2 `apps/api`: `reportFailure` records the failure with its retry kind; recording failures
      are reported, never thrown.
- [x] 2.3 `apps/api`: resolve on success at each process.
- [x] 2.4 `apps/api`: `POST /runs/:id/retry` (analysis or rewrite, one extracted rewrite path);
      `failure` on `GET /runs/:id`.
- [x] 2.5 Specs: record shape and attempts; no message; recording failure; retry both steps;
      `409`; resolution; expiry.

## 3. App

- [x] 3.1 `apps/web`: `retryRun` client; "Try again" on failed runs in the library, resuming in
      the workspace; the reference shown.
- [x] 3.2 `apps/web`: "Try again" on the cover letter, import and export error states where
      missing.
- [x] 3.3 `apps/web`: catalog strings (en, es).

## 4. Verify

- [x] 4.1 `nx run-many -t test,lint,typecheck` for `core`, `api`, `web`.
