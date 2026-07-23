## 1. Shared HTTP contract (libs/core)

- [x] 1.1 `libs/core` `runs-contract.ts`: `QuestionSchema`, `CreateRunRequestSchema`,
      `CreateRunResponseSchema`, `AnswerSchema`, `SubmitAnswersRequestSchema`, `RunViewSchema`;
      infer + export types; export from barrel
- [x] 1.2 Move `Question` to core; update `libs/agents` `deriveQuestions` to return the core
      `Question` (keep the pipeline green)

## 2. Adapters (apps/api)

- [x] 2.1 `adapters/anthropic-llm.ts`: `LlmPort` via `@langchain/anthropic` structured output;
      throw `ValidationError` on non-conforming output; report token usage; forward `onDelta`
      when streaming. Only file importing the LLM SDK
- [x] 2.2 `adapters/firestore-run-store.ts`: `RunStore` via Admin Firestore (`runs/{run_id}`),
      owner-scoped `get`/`update`
- [x] 2.3 `adapters/allow-all-meter.ts`: dev `UsageMeter` (reserve always succeeds)
- [x] 2.4 `testing/in-memory-run-store.ts`: `RunStore` for offline tests

## 3. Seams + composition (apps/api)

- [x] 3.1 `auth.ts`: `OwnerResolver` seam; dev default (header `x-owner-id` or fixed dev user)
- [x] 3.2 `routing.ts`: read `CVGS_WRITER_MODEL`/`CVGS_ANALYST_MODEL` into `ModelRouting`
- [x] 3.3 `composition.ts`: `buildDeps()` assembling `{ pipeline, runStore, meter, owner }`
      from env (Anthropic + Firestore in prod)

## 4. Routes (apps/api)

- [x] 4.1 `routes/runs.ts`: `POST /runs` — validate, `meter.reserve`, create row, `analyze`,
      persist `job_spec`/`gap_report`, `commit`/`release`, return `{ run_id, match_score, questions }`
- [x] 4.2 `POST /runs/:id/answers` — validate, load owner run, map answers to `WriterAnswer[]`,
      stream `write` via `streamSSE` (delta events → terminal result), persist `TailoredResume`
- [x] 4.3 `GET /runs/:id` — owner-scoped `RunView` (status + result, no resume text)
- [x] 4.4 Mount routes on the Hono `app` with injected deps; boundary validation returns 4xx

## 5. Tests (apps/api)

- [x] 5.1 Create-run: returns run_id/match_score/questions; response carries no resume text
- [x] 5.2 Invalid body → 4xx, no run created, no LLM call
- [x] 5.3 Answers: streams deltas then a terminal result; run persisted `done`; resume read
      from store not request
- [x] 5.4 Owner scoping: foreign `run_id` refused on answers and GET
- [x] 5.5 Metering: refused reservation blocks the run (no LLM call); failed analyze releases
- [x] 5.6 Full offline flow with in-memory store + fake LlmPort (no emulator/key)

## 6. Validate

- [x] 6.1 `nx run-many -t typecheck lint test build` green (SDK only in the adapter)
- [x] 6.2 `openspec validate runs-api --strict` passes
