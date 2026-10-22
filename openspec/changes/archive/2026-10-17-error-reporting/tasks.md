# error-reporting — Tasks

## 1. The seam

- [x] 1.1 `apps/api`: `reportFailure(error, { process, step?, subjectId? })` in `telemetry.ts`;
      on `RunsDeps`; returns the event id.
- [x] 1.2 `apps/api`: expected-outcome allowlist replaces `isUnexpected`'s `DomainError` rule.
- [x] 1.3 `apps/api`: `onError` status map; error responses carry `reference`.

## 2. Call sites

- [x] 2.1 `apps/api`: runs (analyze, write, import), cover letters, profile sources, intake,
      export, payments webhook — report every handled failure.
- [x] 2.2 `apps/api`: replace swallowed `.catch(() => undefined)` with reported catches.

## 3. Verify

- [x] 3.1 Specs: handled analyze failure reported with tags; stream failure reported; model
      failure `502`; expected outcomes not reported; swallowed write reported.
- [x] 3.2 `nx run-many -t test,lint,typecheck` for `api`.
