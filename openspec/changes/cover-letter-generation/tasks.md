# Tasks: cover-letter-generation

## 1. Domain (libs/core)

- [x] 1.1 `CoverLetter` Zod schema (`recipient?`, `greeting`, `paragraphs[]`, `closing`,
      `signature`, `still_missing[]`); infer TS type
- [x] 1.2 `CoverLetterSummary` schema (`id`, `run_id`, `created_at`, `target_role?`)
- [x] 1.3 `CoverLetterStore` port (`save`, `getById(owner,id)`, `listByOwner(owner)`)

## 2. Generation use-case (libs/agents)

- [x] 2.1 `cover_letter_writer`: single grounded `LlmPort.generateStructured` call over the run's
      resume + job + confirmed answers; inject `GUIDE`; writer model tier (env-overridable);
      prompt caching on the last user block
- [x] 2.2 Prompt enforces grounding: ungrounded claims → `still_missing`, never the body

## 3. API (apps/api)

- [x] 3.1 `routes/cover-letters.ts`: `POST /runs/:id/cover-letter` — owner-scoped, meter reserve →
      generate → release-on-failure (same transaction), SSE stream; 401/403/429 paths
- [x] 3.2 `GET /cover-letters` (owner summaries only) and `GET /cover-letters/:id` (owner full)
- [x] 3.3 Firestore `CoverLetterStore` adapter (`cover_letters` collection) + in-memory fake

## 4. Web (apps/web)

- [x] 4.1 `src/api.ts`: `generateCoverLetter(runId)` (SSE), `listCoverLetters()`, `getCoverLetter(id)`
- [x] 4.2 `features/cover/GeneratePanel.tsx`: pick a tailored resume (from the library) → generate →
      streamed progress
- [x] 4.3 `features/cover/LetterView.tsx`: render `CoverLetter` + `still_missing` + copy-as-text
- [x] 4.4 `routes/CoverLetters.tsx`: generate + saved-letters list + empty state (replaces #16
      placeholder)

## 5. Tests

- [x] 5.1 `libs/agents`: generation grounds only in provided inputs; ungrounded → `still_missing`
- [x] 5.2 `apps/api`: owner-scoping; metered-before-spend (429 on empty quota, no LLM call);
      atomic reserve+create; SSE terminal `CoverLetter`; list is summary-only
- [x] 5.3 `apps/web`: generate flow streams then shows letter; list + empty state; copy affordance

## 6. Validate

- [x] 6.1 `nx run-many -t typecheck lint test build` green
- [x] 6.2 `openspec validate cover-letter-generation --strict` passes
