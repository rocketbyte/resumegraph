# error-reporting

## Why

`sentry-observability` (#24) reports failures that escape a request handler, and deliberately
skips every `DomainError` as an "expected outcome". Two things now hide real failures:

- **Handled failures are invisible.** The costliest paths catch their own errors to answer the
  caller cleanly — a failed analysis becomes `500 analyze_failed`, a failed rewrite or cover letter
  becomes an SSE `error` event, a failed source import becomes a refusal — and log with
  `console.error`. None of them reaches Sentry. There are 45 local `catch` sites in the routes and
  no explicit capture anywhere.
- **Some domain errors are failures, not outcomes.** `LlmValidationExhaustedError`,
  `LlmIncompleteOutputError` and a price mismatch mean something broke or a model misbehaved, but
  as `DomainError`s they are never reported, and `onError` turns every one it does not name into a
  bare `500`.
- **Six follow-up writes are swallowed** (`.catch(() => undefined)`), including marking a run
  `failed`: if that write fails, the run stays `writing` forever and nobody knows.

## What Changes

- **Expected outcomes are an explicit, short list** — a rejected credential, a refused quota or
  rate limit, a declined payment, payments switched off, an unsupported upload. Everything else
  is a failure and is reported.
- **One reporting seam, `reportFailure(error, context)`,** used wherever a route handles a
  failure instead of throwing it. It reports to Sentry with bounded scalar tags — the process
  (`run.analyze`, `run.write`, `cover_letter.generate`, …), the step, the subject id — and returns
  the event id so the response can carry it.
- **Every domain error has a deliberate status** in `onError`: model output failures `502`,
  misconfiguration `503`, rate limit `429`, unsupported media `415`; anything unknown stays `500`.
  Error responses carry a `reference` (the Sentry event id) the user can quote to support.
- **No swallowed errors:** a failed follow-up write is reported, never discarded.

## Non-goals

- Recording failures for retry — that is `process-failure-audit` (#96), which builds on the seam
  introduced here.
- Alerting rules and dashboards in Sentry (configuration, not code).

## Impact

- **Owner:** modifies `observability`. No port or adapter changes.
- **Cost:** more Sentry events — the ones that were being lost.
- **PII:** unchanged rules. Reports carry the error, its stack, scalar tags and the account uid;
  the existing `beforeSend` scrubbing applies. Error messages from the model path name schema
  paths and rules, never résumé text.
