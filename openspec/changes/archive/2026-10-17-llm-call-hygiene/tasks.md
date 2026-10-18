# llm-call-hygiene — Tasks

## 1. Core

- [x] 1.1 `libs/core`: `LlmIncompleteOutputError` (`llm_incomplete_output`) carrying the stop reason.

## 2. Adapter

- [x] 2.1 `apps/api`: `withStructuredOutput(..., { method: "jsonSchema" })`; parse the raw text and
      validate with Zod in the adapter so `ValidationError.output` is the model's value.
- [x] 2.2 `apps/api`: `thinking: { type: "disabled" }` on every call.
- [x] 2.3 `apps/api`: `max_tokens` / `refusal` stop reasons raise `LlmIncompleteOutputError`.
- [x] 2.4 `apps/api`: correct the cache-minimum comments (Opus 4.8 and Sonnet 5 cache from 1,024
      tokens; Haiku 4.5 from 4,096).
- [x] 2.5 Specs: rejected output is carried; incomplete output raises; request shape.

## 3. Verify

- [x] 3.1 `libs/agents`: an incomplete-output error is not repaired (spec).
- [x] 3.2 `nx run-many -t test,lint,typecheck` for `core`, `agents`, `api`.
- [x] 3.3 Live check against the real API: every schema (`JobSpec`, `GapReport`, `TailoredResume`,
      `CoverLetter`, `ResumeObject`, `MergePlan`) compiles and validates on the first attempt.
