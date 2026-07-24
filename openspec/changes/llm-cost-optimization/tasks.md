## 1. Make constraints visible to the model (libs/core)

- [x] 1.1 `job.ts`: add `.describe()` to `Requirement.id` (kebab-case + example), `text`, `priority`, `keywords`, and to `JobSpec.title`/`company`/`seniority`/`requirements`, porting the prototype's `Field(description=...)` wording
- [x] 1.2 `gap.ts`: add `.describe()` to `match_score` ("score BEFORE tailoring"), `verdict`, `requirement_id`, `evidence`, `resume_proof`; give `question` the full conditional rule that `.refine()` cannot express
- [x] 1.3 `gap.ts`: keep the `.refine()` as the server-side invariant — it is a correctness check, not the model's only notice of the rule
- [x] 1.4 `resume.ts`: make `contact.email` optional; add `.describe()` to `start`/`end` (format + `Present`), `bullets`, `tech`, `skills`, `summary`, `headline`
- [x] 1.5 `tailoring.ts`: add `.describe()` to `changes` and `still_missing`
- [x] 1.6 `errors.ts`: `ValidationError` carries the rejected `output` (optional readonly, default-safe for existing call sites)

## 2. Stop paying for duplicated context (libs/agents)

- [x] 2.1 `prompts.ts`: drop `null, 2` from every `JSON.stringify` in prompt assembly
- [x] 2.2 `prompts.ts`: project the gap report for the writer to `{ requirement_id, evidence }`; omit `resume_proof` and `question`
- [x] 2.3 Confirm the `analyze` segment's returned `GapReport` is untouched by the projection

## 3. Make repairs rare, cheap, and informed (libs/agents)

- [x] 3.1 `structured.ts`: on repair, append the rejected output as an assistant turn before the issue list
- [x] 3.2 `structured.ts`: keep the attempt cap and the typed `LlmValidationExhaustedError` exit unchanged

## 4. Prompt caching + usage reporting (apps/api, libs/core ports)

- [x] 4.1 `ports/llm.ts`: extend `LlmUsage` with optional `cacheReadTokens` / `cacheWriteTokens`
- [x] 4.2 `anthropic-llm.ts`: set an ephemeral cache breakpoint on the last user content block (NOT the system block — tools+system alone is under Opus's 4,096-token minimum); default TTL, no `1h`
- [x] 4.3 `anthropic-llm.ts`: read `cache_read_input_tokens` / `cache_creation_input_tokens` from the provider response into `LlmUsage`
- [x] 4.4 `anthropic-llm.ts`: pass the rejected value into `ValidationError`
- [x] 4.5 `state.ts`: widen `NodeUsage` to carry the cache counts
- [x] 4.6 `runs.ts`: emit per-node usage with the `run_id` on both routes; assert no resume/answer text in the emitted record

## 5. Tests

- [x] 5.1 `json-schema.spec.ts`: assert the converted `GapReport` schema carries a `question` description conveying the conditional rule, and `JobSpec` an `id` description conveying kebab-case
- [x] 5.2 `schemas.spec.ts`: a `ResumeObject` with no `contact.email` parses; `Match` refinement behavior unchanged
- [x] 5.3 `prompts` test: writer prompt contains no `resume_proof`/`question` text, still contains each answer and each requirement's evidence, and embeds no indented JSON
- [x] 5.4 `repair.spec.ts`: the repair conversation includes the rejected output as an assistant turn; existing cap/typed-failure cases still pass
- [x] 5.5 Run `nx run-many -t test lint typecheck` across affected projects

## 6. Measure and record

- [x] 6.1 Recompute the per-node token/cost table on the reference sample and confirm the typical completed run lands below the prototype's $0.143
- [x] 6.2 Update the ROADMAP's cost-discipline note — the "no caching (prefix below Opus's minimum)" claim is measurably wrong at the user-block breakpoint
- [x] 6.3 Update `agent-pipeline`'s cost figure reference if it is quoted anywhere outside its own proposal

## 7. Cache-friendly prompt ordering (added during implementation)

- [x] 7.1 `ports/llm.ts`: `LlmMessage` gains `cacheBreakpoint?: boolean` so the prompt author declares the stable boundary
- [x] 7.2 `prompts.ts`: render the resume FIRST, in its own message, with the breakpoint after it — a prefix match is worthless if the volatile part leads
- [x] 7.3 `anthropic-llm.ts`: honor `cacheBreakpoint` in addition to always marking the tail
- [x] 7.4 `anthropic-llm.spec.ts`: assert both breakpoints, the system block staying unmarked, and cached-token accounting

## 8. Model routing (owner decision, taken after measurement)

- [x] 8.1 `routing.ts`: add `extractorModel` — one tier per node, since the three nodes are not the same kind of work
- [x] 8.2 `nodes/job-analyst.ts`: route to the extractor tier
- [x] 8.3 `composition.ts`: defaults Haiku 4.5 / Sonnet 5 / Sonnet 5, each overridable (`CVGS_EXTRACTOR_MODEL` added)
- [x] 8.4 `.env` + `.env.example`: document the third tier
- [x] 8.5 Update every `ModelRouting` fixture; assert `job_analyst` and `gap_analyst` resolve to different tiers
- [x] 8.6 Re-measure: $0.0915 cold, $0.0824 warm — 36% below the Python prototype
