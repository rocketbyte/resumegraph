# process-failure-audit

## Why

When a process fails today, what survives is a `failed` badge on a run and a `console.error`.
Nothing records which process failed, at which step, how many times, or where its inputs are —
so nobody (the candidate, support, or an operator) can retry it with confidence, and a failed
run in the library is a dead end: it has no action.

## What Changes

- **Every failed process leaves an audit record** in `process_failures`: the process
  (`run.analyze`, `run.write`, `cover_letter.generate`, `profile.source_add`, `intake.extract`,
  `export.pdf`, `payment.webhook`), the step, the subject it concerns (run id, letter id, stored
  upload ref, provider event id), the error class and code, the attempt number, the Sentry event
  id, and **how it can be retried**:
  - `server` — the inputs are stored and the API can re-run it (`run.analyze`, `run.write`);
  - `resend` — the inputs are held only by the app, which re-sends them (a letter from a posting,
    an import, an export);
  - `provider` — the provider redelivers it (payment webhooks answered non-2xx).
    The record is written by the same `reportFailure` seam that reports to Sentry (#95), so a
    failure cannot be reported without being audited, or the reverse.
- **`POST /runs/:id/retry`** re-runs a failed run from the step that failed: analysis again
  (drawing the allowance again — the failed attempt's was refunded), or the rewrite with every
  stored answer (no charge — the allowance was spent at analysis). On success the run's open
  failure records are marked resolved.
- **The run view says what failed:** `failure: { step, reference }` on a failed run.
- **The app offers "Try again"** on a failed run in the library, which resumes from the failed
  step without asking the candidate for anything again. The cover letter, import and export error
  states offer "Try again" that re-sends the same input.
- Records **expire after 30 days** (`expires_at`, Firestore TTL) and are keyed by account uid so
  account deletion (#28) removes them.

## Non-goals

- Automatic retries or a background queue.
- An operator UI. Operators read `process_failures` and Sentry, joined by the event id.
- Storing inputs that are deliberately not stored today (a posting for a letter, its notes).

## Impact

- **Owner:** introduces `failure-audit`. The `FailureLog` port is defined in `libs/core`
  (`domain-ports`); its Firestore adapter is implemented by this change. Adds one route to the
  runs API and one field to the run view.
- **Cost:** one Firestore write per failure. A retried analysis draws one allowance, like the
  first attempt; a retried rewrite draws none and is rate limited (#94).
- **PII:** records hold ids, codes, counts, timestamps and the account uid — never résumé text,
  answers, postings, model output or error messages. They point at runs, which already hold
  personal data under their own retention; they add none. Retained 30 days; deleted with the
  account.
