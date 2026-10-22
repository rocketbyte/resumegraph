## Context

`reportFailure(error, context)` (#95) is the single place a handled failure is reported. Runs
already store what a retry needs: `resume_text`, `job_text`, and every answer (merged before the
rewrite starts). The rewrite route treats an empty `answers` list as "use what is stored".

## Decisions

- **Audit inside `reportFailure`.** It takes the account uid and a `retry` kind with the process;
  it writes the record after reporting, so the record carries the Sentry event id. A failure to
  write the record is itself reported, and never masks the original error.
- **Record shape (`FailureRecordSchema`, `libs/core`):** `failure_id`, `owner_id`, `process`,
  `step?`, `subject_id?`, `error_class`, `error_code?`, `retry: server|resend|provider`,
  `attempt`, `sentry_event_id?`, `created_at`, `expires_at`, `resolved_at?`. `attempt` counts the
  open records for the same `(owner, process, subject)`, so repeated failures are visible as such.
- **No error messages in the record.** Messages from third parties can quote input. The class and
  a stable code are enough to act on; the stack lives in Sentry, behind its scrubbing.
- **`POST /runs/:id/retry`** answers `409 not_failed` unless the run is `failed`. With no gap
  report it re-runs analysis (same response as `POST /runs`); with one it streams the rewrite
  exactly as `POST /runs/:id/answers` with no new answers — one code path, extracted, not copied.
- **`failure` on the run view** comes from the newest open record for that run; `reference` is
  its Sentry event id, which the app shows so a candidate can quote it.
- **Resolution** marks open records for `(owner, process, subject)` with `resolved_at` when the
  same process later succeeds for that subject, whether by retry or by a fresh attempt.
- **TTL:** `expires_at = created_at + 30 days`; a `fieldOverrides` TTL entry in
  `firestore.indexes.json`. Reads ignore expired records, since TTL deletion can lag by a day.
