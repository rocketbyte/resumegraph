# @resumegraph/core

Framework-free domain layer for cv-graph-stack. Depends only on `zod`; imports no
internal project and no framework/SDK (enforced by Nx module boundaries).

Contents:

- **Schemas** (single source of truth; TS types are `z.infer`red): `JobSpec`,
  `GapReport`, `ResumeObject`, `TailoredResume`. These are the LLM-facing schemas
  and stay within standard JSON-Schema support so they can be used as
  structured-output targets.
- **`GUIDE`** — the 2026 recruiter/ATS output standard injected into every agent.
- **Ports** — interfaces implemented by adapters elsewhere: `LlmPort`, `RunStore`,
  `ResumeFileStore`, `UsageMeter`, `Clock`, `IdGenerator`.
- **Errors** — `DomainError`/`ValidationError` and `parse`/`safeParse` helpers.

## PII convention

Resume text, the structured `ResumeObject`, and interview answers are dense
personal data. They are marked **two ways** so retention and deletion logic can
target them mechanically:

1. The `PersonalData<T>` type alias (`libs/core/src/lib/pii.ts`) wraps the type at
   its declaration. It is transparent (`= T`) — a documented marker only, so
   values stay plain and JSON-Schema-convertible.
2. A `@pii` JSDoc tag on the declaration, so every personal-data surface is
   grep-able across the codebase (`rg '@pii'`).

Personal-data surfaces today: `ResumeObject`, `ResumeText`, `InterviewAnswer`, and
the `resume_text` / `answers` / `result` fields of `RunRecord`. The
`pii-retention-deletion` change (order 11) consumes this convention to drive the
retention TTL and hard-delete paths across Firestore, Cloud Storage, and rendered
artifacts.
