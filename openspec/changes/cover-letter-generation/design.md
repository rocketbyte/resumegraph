# Design: cover-letter-generation

## Context

A completed run already holds the structured `ResumeObject`, the job/requirements, and the
candidate's confirmed interview answers — the exact, already-grounded inputs a cover letter needs.
So cover-letter generation is a **single grounded LLM call over an existing run**, not a new
analysis pipeline. It reuses `LlmPort` (Anthropic adapter + model routing, #6), the `GUIDE` digest
(#3), and the `UsageMeter` (#8); it adds a small use-case, one endpoint, one store, and one UI
section.

## Goals / Non-Goals

**Goals**

- Grounded, honest cover letters: use only the run's resume + job + confirmed answers; never invent.
- One priceable, metered LLM call per letter, reserved in the same transaction (the #8 gate).
- Structured `CoverLetter` object with a grounding audit; streamed to the UI; saved owner-scoped.
- The Cover letters section: generate from a tailored resume, view, copy.

**Non-Goals**

- From-scratch letters with no run; templated PDF/LaTeX export; pipeline/model/pricing changes.

## Generation model

- **Input:** an existing run id owned by the caller. The use-case loads that run's `ResumeObject`,
  the job requirements, and the confirmed answers.
- **`cover_letter_writer` use-case (`libs/agents`):** one `LlmPort.generateStructured` call
  constrained by the `CoverLetter` schema, with a grounded prompt: _write only from the provided
  resume and confirmed answers; anything not grounded goes to `still_missing`, never into the
  letter._ Injects the `GUIDE` digest (tone, no AI-slop verbs, quantified specifics) and uses the
  configured writer model tier (env-overridable), with prompt caching on the last user block —
  consistent with `llm-cost-optimization` (#11).
- **Output:** a `CoverLetter` object: `{ recipient?, greeting, paragraphs[], closing, signature,
still_missing[] }`, typed from `@cvgs/core`.

## API

- `POST /runs/:id/cover-letter` — owner-scoped; **metered in the same transaction** via
  `UsageMeter` (reserve → generate → on failure release), mirroring how `POST /runs` gates spend;
  SSE-streamed like the writer (progress deltas → terminal `CoverLetter`). Rejects 401 unauth,
  403/404 for a run the caller does not own, and 429 when quota is exhausted (before any LLM call).
- `GET /cover-letters` — owner-scoped **summaries only**: `{ id, run_id, created_at, target_role? }`
  — never the letter body.
- `GET /cover-letters/:id` — owner-scoped full letter for one id.

## Storage

- `CoverLetterStore` port (`libs/core`): `save`, `getById(owner,id)`, `listByOwner(owner)`. New
  Firestore-backed `cover_letters` collection (owner-scoped), plus an in-memory fake for dev/tests.
- Retention/hard-delete for `cover_letters` is **added to `pii-retention-deletion` (#19)** — this
  change stores the data; #19 owns its TTL and delete path. The ROADMAP names #19 as a launch
  dependency for this feature.

## Web (Cover letters section)

- Replaces the #16 placeholder. Two states:
  - **Generate:** pick one of your tailored resumes (from the resume library, #17) → _Generate
    cover letter_ → streamed progress → the letter.
  - **View/manage:** a list of saved letters (summaries) with open + copy-to-text; empty state
    guides the user to generate their first from a resume.
- Reuses the SSE client (#10) and design-system primitives (#14); lives under the shell route (#16).

## File plan

```
libs/core/src/…                         # CoverLetter schema; CoverLetterStore port
libs/agents/src/…                       # cover_letter_writer use-case (grounded, one LLM call)
apps/api/src/routes/cover-letters.ts    # POST /runs/:id/cover-letter (SSE, metered), GET list/one
apps/api/src/adapters/…                 # Firestore CoverLetterStore + in-memory fake
apps/web/src/api.ts                     # generateCoverLetter (SSE), listCoverLetters, getCoverLetter
apps/web/src/routes/CoverLetters.tsx    # generate + list/view (replaces #16 placeholder)
apps/web/src/features/cover/…           # generate panel, letter view, copy
```

## Decisions

- **Ground in an existing run, not from scratch.** The run already encodes confirmed truth; this
  makes the letter honest by construction and costs one call (no re-analysis). From-scratch letters
  would reintroduce the invention risk the whole product is built to avoid — deferred.
- **Metered in the same transaction, reusing the existing meter.** The hard launch gate forbids an
  un-metered billable endpoint; reserving quota in the create transaction (like runs) satisfies it
  without a new plan or price — cover letters draw on the existing run allowance.
- **New `CoverLetterStore` port, single-owned here.** Keeps clean architecture (no SDK in the
  use-case) and avoids overloading `RunStore`; retention for its collection is delegated to #19.
- **Structured object with a grounding audit.** Mirrors the resume writer: a typed `CoverLetter`
  (not a text blob) with `still_missing`, so the UI can render and the honesty guarantee is visible.
- **Reuse SSE + model routing + caching.** No new streaming, provider, or cost machinery — one more
  call site over the same adapters.

## Risks / Trade-offs

- [Invention risk] → the prompt and schema force ungrounded content into `still_missing`; the
  inputs are the already-confirmed run context, so there is no new source of unverified claims.
- [Cost of a new billable endpoint] → single call, cached prefix, configured tier, reuses run
  context (no extra analyst calls); strictly behind the meter (429 before any LLM call on empty
  quota).
- [PII of stored letters] → owner-scoped collection, summary-only listing, and retention/delete
  delegated to #19 (named as a launch dependency), consistent with PII-by-default.

## Migration Plan

Additive across all layers: new schema/port (`libs/core`), use-case (`libs/agents`), routes +
adapter (`apps/api`), and the Cover letters section (`apps/web`, replacing the placeholder). No
data migration. The feature is not launched until #19 covers `cover_letters` retention/deletion.
Rollback = remove the routes/section and restore the #16 placeholder; the meter and run pipeline
are untouched.
