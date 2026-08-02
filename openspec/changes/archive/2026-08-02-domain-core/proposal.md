## Why

The whole system rests on a handful of typed contracts (job spec, gap report, structured
resume object) and one behavioral constant (the 2026 ATS `GUIDE`). Defining them once, in
a framework-free library, is what lets the graph, the API, the UI, and the renderer share a
single source of truth instead of drifting apart.

## What Changes

- Populate `libs/core` with the domain layer, all framework-free:
  - **Zod schemas** (single source of truth; TS types are `z.infer`red):
    `Requirement`, `JobSpec`, `Match`, `GapReport`, and the structured `ResumeObject`
    (name, contact, links, summary, skills, `experience[]` with company/title/dates/
    bullets/tech, `education[]`, certifications) plus `TailoredResume`
    (`resume_object`, `changes[]`, `still_missing[]`).
  - The **`GUIDE`** constant — the 2026 recruiter/ATS rules — exported once so every agent
    injects the identical text.
  - **Ports (interfaces)** for the outside world so use-cases stay framework-free:
    `LlmPort`, `RunStore`, `ResumeFileStore`, `UsageMeter`, `Clock`, `IdGenerator`.
  - Domain **error types** and a `Result`/validation helper for schema parsing.
- No implementations of the ports here — only the contracts. Adapters live with their
  features (Firestore, Anthropic, Stripe, Cloud Storage).

## Capabilities

### New Capabilities

- `domain-model`: The typed contracts and validation rules for job specs, gap reports, and
  the structured resume object — the shared vocabulary every other capability speaks.
- `domain-ports`: The interfaces (LLM, run store, file store, usage meter, clock, ids)
  that decouple use-cases from Firebase, Anthropic, and Stripe.

### Modified Capabilities

<!-- none -->

## Impact

- **New:** `libs/core/src` schema modules, `GUIDE`, ports, error types; exported via the
  `@cvgs/core` barrel.
- **Dependencies:** `zod` only. No LLM SDK, no Firebase SDK — those are behind ports.
- **Cost/PII:** none directly, but this change **defines the PII surface**: `ResumeObject`
  and interview answers are flagged in-type as personal data so downstream retention/delete
  logic can target them. No data is stored or transmitted here.
