## 1. Library setup (libs/agents)

- [ ] 1.1 Ensure `libs/agents` exists (from `bootstrap-monorepo`), tags `scope:agents`,`type:lib`, depends on `@cvgs/core`
- [ ] 1.2 Add deps: `@langchain/langgraph`, `@langchain/core` (and `@langchain/anthropic` used ONLY by the adapter, not graph logic)
- [ ] 1.3 Lay out `src/`: `graph.ts`, `nodes/job-analyst.ts`, `nodes/gap-analyst.ts`, `nodes/writer.ts`, `prompts.ts`, `state.ts`, `routing.ts`, `interview.ts`, `index.ts`

## 2. Graph state & prompts

- [ ] 2.1 `state.ts`: define the graph state (resume_text, job_text, job_spec, gap_report, answers, result) typed from `@cvgs/core` schemas
- [ ] 2.2 `prompts.ts`: port the three system prompts from `cv_tailor.py` faithfully; inject `GUIDE` from `@cvgs/core` into each; no second copy of GUIDE

## 3. Nodes (structured output via LlmPort)

- [ ] 3.1 `job_analyst`: build messages, call `LlmPort.structured(JobSpecSchema, …, { model: analystModel })`, return `job_spec`
- [ ] 3.2 `gap_analyst`: call with `GapReportSchema` (analyst tier); enforce one-question-per-weak-req via the schema refinement
- [ ] 3.3 `writer`: call with `TailoredResumeSchema` (writer tier), streaming; grounding-only instruction; ungroundable → `still_missing`
- [ ] 3.4 Wrap each node call in bounded repair-retry: on schema-validation failure, re-prompt with the error up to the attempt cap, else typed error

## 4. Segments & interview helper

- [ ] 4.1 `graph.ts`: assemble the `StateGraph`; expose `analyze(resume, job) → { job_spec, gap_report }` (no checkpointer/interrupt)
- [ ] 4.2 `graph.ts`: expose `write({ job_spec, gap_report, answers, resume }) → TailoredResume` with streaming
- [ ] 4.3 `interview.ts`: pure `deriveQuestions(gap_report, job_spec) → Question[]` (no LLM) for `runs-api` to render the batched form

## 5. Routing, usage, errors

- [ ] 5.1 `routing.ts`: `writerModel`/`analystModel` tier config injected by the caller; no concrete model ids embedded in graph logic
- [ ] 5.2 Surface per-node token usage (input/output) from each call for cost attribution
- [ ] 5.3 Define typed pipeline errors (validation-exhausted, llm-failure) in/using `@cvgs/core` error types

## 6. Tests

- [ ] 6.1 Unit tests per node with a fake `LlmPort` (deterministic): asserts schema conformance, one-question rule, routing tier used
- [ ] 6.2 Repair-retry test: fake port returns invalid then valid → node recovers; always-invalid → typed error within cap
- [ ] 6.3 Segment test: `analyze` then `write` bridges without a checkpointer
- [ ] 6.4 Behavioral parity smoke test on the prototype's sample resume/posting: no invented employer/title/date/degree/metric; `still_missing` populated when a must_have is unprovable (gated behind a real-key env flag)

## 7. Validate

- [ ] 7.1 `nx test agents` and `nx lint agents` green (boundary: imports only `@cvgs/core`)
- [ ] 7.2 `openspec validate agent-pipeline --strict` passes
