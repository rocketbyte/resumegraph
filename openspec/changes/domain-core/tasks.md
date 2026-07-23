## 1. Library setup (libs/core)

- [x] 1.1 Ensure `libs/core` exists (from `bootstrap-monorepo`) with tags `scope:core`,`type:lib` and `zod` as a dependency
- [x] 1.2 Create the `src/` module layout: `job.ts`, `gap.ts`, `resume.ts`, `tailoring.ts`, `guide.ts`, `errors.ts`, `ports/`, `index.ts`

## 2. Domain-model schemas

- [x] 2.1 `job.ts`: `RequirementSchema` (kebab `id`, `text`, `priority` enum, non-empty `keywords`) + `JobSpecSchema` (`title`, optional `company`/`seniority`, `requirements[]`); infer + export types
- [x] 2.2 `gap.ts`: `MatchSchema` (`requirement_id`, `evidence` enum, optional `resume_proof`, conditional `question`) + `GapReportSchema` (`match_score` 0–100 int, `verdict`, `matches[]`); enforce "question required unless strong" with a refinement
- [x] 2.3 `resume.ts`: `ContactSchema`, `LinkSchema`, `ExperienceSchema` (`company`,`title`,`start`,`end`,`bullets[]`,`tech[]`), `EducationSchema`, `SkillGroupSchema`, and `ResumeObjectSchema` composing them
- [x] 2.4 `tailoring.ts`: `TailoredResumeSchema` = `{ resume_object, changes[], still_missing[] }`
- [x] 2.5 `guide.ts`: port the `GUIDE` constant from `../cvAnalizer/cv_tailor.py` verbatim (single source)

## 3. PII marking

- [x] 3.1 Define the personal-data convention (JSDoc `@pii` + a `PersonalData<T>` type alias) and apply it to `ResumeObject`, raw resume/job text, and answer types
- [x] 3.2 Document the convention in `libs/core/README.md` so retention/delete work can target it

## 4. Ports

- [x] 4.1 `ports/llm.ts`: `LlmPort` with `structured<T>(schema, messages, opts)`; `opts` carries `model` routing + `stream`
- [x] 4.2 `ports/run-store.ts`: `RunStore` (create/get/update, owner-scoped, `run_id`-keyed)
- [x] 4.3 `ports/file-store.ts`: `ResumeFileStore` (put/get/delete, TTL on rendered artifacts)
- [x] 4.4 `ports/usage-meter.ts`: `UsageMeter` (reserve/commit/release)
- [x] 4.5 `ports/clock.ts` + `ports/id.ts`: `Clock`, `IdGenerator`
- [x] 4.6 `errors.ts`: domain error types + a `parse`/`safeParse` helper returning a typed result

## 5. Barrel + guards

- [x] 5.1 Re-export every schema, type, `GUIDE`, and port from `src/index.ts`
- [x] 5.2 Confirm `@cvgs/core` has no internal deps and only `zod` externally (boundary lint passes)

## 6. Tests

- [x] 6.1 Unit tests: valid/invalid cases for each schema (priority enum, empty keywords, score range, conditional question, missing company)
- [x] 6.2 JSON-Schema conversion test: each LLM-facing schema converts without throwing
- [x] 6.3 Ports have no runtime import of any SDK (assert via a dependency-cruiser/lint check or import test)

## 7. Validate

- [x] 7.1 `nx test core` and `nx lint core` green
- [x] 7.2 `openspec validate domain-core --strict` passes
