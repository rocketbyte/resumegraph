## Decisions

- **Classification by an allowlist of expected outcomes, in `apps/api`.** `UnauthorizedError`,
  `PaymentDeclinedError`, `PaymentUnavailableError`, `UnsupportedMediaTypeError` and
  `RateLimitedError` are outcomes. Everything else — including the other `DomainError`s — is a
  failure. An allowlist fails safe: a new error class is reported until someone decides it is an
  outcome, instead of being silenced by default because it extends `DomainError`.
- **`reportFailure` lives in `telemetry.ts`** (the composition layer that already owns Sentry),
  and is passed to routes through `RunsDeps` so route code stays testable without Sentry.
  With no client configured it logs once and returns `undefined`.
- **Tags, not context blobs:** `cvgs.process`, `cvgs.step`, `cvgs.subject_id`, bounded like span
  attributes. No request body, no model output.
- **The Sentry middleware keeps owning unhandled errors;** `reportFailure` is only for handled
  ones, so nothing is reported twice.
- **Status map:** `LlmValidationExhaustedError`, `LlmIncompleteOutputError`,
  `SemanticRepairExhaustedError` → `502 model_output_failed`; `MisconfiguredError` → `503`;
  `RateLimitedError` → `429` with `Retry-After`; `UnsupportedMediaTypeError` → `415`;
  `PriceMismatchError` → `409 price_changed`; the existing three unchanged; anything else `500`.
