## Context

The Python prototype (`../cvAnalizer/cv_tailor.py`) proved the schemas with Pydantic models
(`Requirement`, `JobSpec`, `Match`, `GapReport`, `TailoredResume`) and one `GUIDE` constant.
`DESIGN.md` then upgraded the writer's output from a markdown blob to a **structured resume
object** so templates are a data operation, not a reparse. `libs/core` is the TypeScript home
for those contracts. It must stay dependency-free (only `zod`) so the graph, API, UI, and
renderer can all import it without pulling in Firebase, Anthropic, or Stripe.

## Goals / Non-Goals

**Goals:**

- One authoritative Zod schema per domain concept; TS types are `z.infer`red, never written twice.
- A `ResumeObject` rich enough to render every template without re-parsing text.
- Ports that let use-cases depend on interfaces, so adapters (Firestore/Anthropic/Stripe/
  Storage) are swappable and testable.
- Schemas usable as LLM structured-output targets (JSON-Schema-friendly: no unsupported Zod
  features in the LLM-facing subset).

**Non-Goals:**

- No adapter implementations (no Firebase/Anthropic/Stripe code here).
- No use-case orchestration (that is `agent-pipeline`/`runs-api`).
- No persistence/DTO mapping logic beyond the type contracts.

## Decisions

- **Zod as single source of truth.** Every type is `z.infer<typeof XSchema>`. Rationale:
  the same schema validates API bodies, constrains LLM output, and types the UI — three
  jobs, one definition. Alternative (hand-written TS interfaces + separate validators)
  duplicates and drifts.
- **Schema module boundaries.** `job.ts` (`Requirement`, `JobSpec`), `gap.ts` (`Match`,
  `GapReport`), `resume.ts` (`ResumeObject` + sub-schemas), `tailoring.ts` (`TailoredResume`),
  `guide.ts` (`GUIDE`), `ports/*`, `errors.ts`. Barrel re-exports from `src/index.ts`.
- **`ResumeObject` shape** (from DESIGN.md): `name`, `contact` (email/phone/location),
  `links[]`, `headline`, `summary`, `skills[]` (flat grouped list, no rating bars),
  `experience[]` (`company`, `title`, `start`, `end`, `bullets[]`, `tech[]`), `education[]`,
  `certifications[]`. Dates are strings (`"2021-03"` / `"Present"`) — display fidelity over
  date math.
- **`TailoredResume` = `{ resume_object, changes[], still_missing[] }`** — replaces the
  prototype's `resume_markdown`. `still_missing` is the honesty backstop.
- **PII flagging in-type.** `ResumeObject`, interview answers, and raw resume/job text carry
  a documented "personal data" marker (a branded type / JSDoc `@pii` convention) so the
  retention + delete change can target them mechanically. No runtime cost.
- **LLM-facing subset constraint.** Schemas used as structured-output targets avoid Zod
  features that don't map to JSON Schema cleanly (`.transform`, `.brand` on the wire,
  lazy/recursive). Branding/PII markers live on the port/domain side, not the LLM schema.
- **Ports are pure interfaces + Zod-typed I/O:**
  - `LlmPort.structured<T>(schema, messages, opts) → Promise<T>` — the only LLM seam;
    `opts` carries model routing (Opus/Sonnet) and streaming. The graph never imports an SDK.
  - `RunStore` — create/get/update run rows keyed by `run_id` (server-side PII holder).
  - `ResumeFileStore` — put/get/delete original uploads + rendered artifacts (TTL-aware).
  - `UsageMeter` — `reserve(userId)` / `commit` / `release`; the metering gate call site.
  - `Clock`, `IdGenerator` — determinism seams for tests.

## Risks / Trade-offs

- [Zod schema drifts from what the LLM can emit] → Keep a `libs/core` unit test that
  compiles each LLM-facing schema to JSON Schema and asserts it stays within the supported
  subset.
- [Over-modeling the resume object early] → Start from the DESIGN.md shape exactly; extend
  only when a template needs a field. Additive changes are cheap; a wrong core shape is not.
- [PII marker via branding adds friction] → Use a lightweight JSDoc/type-alias convention
  rather than heavy branded types on every field; the goal is discoverability, not ceremony.

## Migration Plan

Additive to an empty `libs/core`. No data migration. Rollback = revert the library.

## Open Questions

- Whether `skills` should be a flat `string[]` or grouped `{ group, items[] }[]`. Leaning
  grouped (DESIGN.md says "flat keyword list grouped by type") — resolve when the first
  template renders. Default to grouped; a template can flatten trivially.
