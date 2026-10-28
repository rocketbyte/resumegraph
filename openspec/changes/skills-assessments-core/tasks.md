## 1. Core (`libs/core`)

- [ ] 1.1 `assessment.ts`: `topicKey`, `topicSlug`, `assessmentTopics(profile)` (trim, length, dedupe, cap 40)
- [ ] 1.2 Schemas: `QuestionKind` (`single`, `multiple`), `AssessmentQuestion`, `AssessmentPaper`, `AssessmentGrading`, `AssessmentResult`, `PublishedScore`; `percent`, `verdictBand`, `byLevel`
- [ ] 1.3 Ports: `AssessmentProvider`, `AssessmentResultStore` (get, list, listPublic, recordAttempt, setPublic, remove, removeAllForOwner)
- [ ] 1.4 Errors: `AssessmentUnavailableError`, `AssessmentTopicRejectedError`, `AssessmentExpiredError`; `FailureProcessSchema` + `assessment.prepare`, `assessment.grade`
- [ ] 1.5 Data inventory: `assessment_results`; processors list: Synapset (topic names, answers when grading, not kept)
- [ ] 1.6 Unit tests: topic derivation, verdict bands, per-level scoring

## 2. API (`apps/api`)

- [ ] 2.1 `adapters/synapset-assessments.ts` (prepare with 200/202 handling, grade, error mapping, 10 s timeout) and `unavailableAssessmentProvider`
- [ ] 2.2 `adapters/firestore-assessment-result-store.ts` (transactional `recordAttempt`, idempotent by `attempt_id`) and the memory store
- [ ] 2.3 Routes: `GET /assessments`, `POST /assessments/prepare`, `POST /assessments/grade`, `PUT /assessments/:topic/visibility`, `DELETE /assessments/:topic`
- [ ] 2.4 Rate limits `assessment_prepare` (60/h), `assessment_grade` (30/h); `onError` branches; `reportFailure` on prepare and grade failures
- [ ] 2.5 Composition: provider from `SYNAPSET_URL`/`SYNAPSET_API_KEY`, store, eraser; bind `SYNAPSET_API_KEY` in `main.ts`; `SYNAPSET_URL` in `.env.deploy` docs
- [ ] 2.6 Public resume response gains `assessments` (published, best first, max 12)
- [ ] 2.7 Route tests: list, prepare ready/pending/unavailable, grade + idempotent repeat + best/latest, visibility on the public response, rate limit; adapter test against a fake fetch
- [ ] 2.8 README: Synapset config, retry table rows

## 3. Web (`apps/web`)

- [ ] 3.1 `AssessmentsClient` (list, prepare, grade, setPublic, remove) on the API client
- [ ] 3.2 `/assessments` topic grid: score ring, not taken, attempts, public badge, no-profile and unavailable states; Soon badge removed from the sidebar row
- [ ] 3.3 `AssessmentFlow` outside the shell: intro → preparing (bounded wait) → taking → grading → results
- [ ] 3.4 `takeReducer` with session persistence; leave confirmation
- [ ] 3.5 Answer registry: `RadioAnswer`, `CheckboxAnswer`, unsupported fallback
- [ ] 3.6 Take layout: timer, progress, level chip, question card, sticky Back/Next/Finish, keyboard
- [ ] 3.7 Results: animated ring, verdict, per-level bars, time, review, publish switch, Retake, Done
- [ ] 3.8 Public page: Verified skills panel
- [ ] 3.9 Copy in `messages/{en,es}.json`
- [ ] 3.10 Tests: the flow's main path (answer → finish → result), a failed grade keeps answers, reload resumes; the topic list; the public panel

## 4. Configuration and checks

- [ ] 4.1 Synapset dev: account `resumegraph` and a key scoped `assessments:read,assessments:write,assessments:grade` (confirmed with the owner)
- [ ] 4.2 `SYNAPSET_API_KEY` in Secret Manager; `SYNAPSET_URL` in the deploy config (confirmed with the owner)
- [ ] 4.3 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, the spec typecheck, `pnpm nx format:check`
- [ ] 4.4 A live take against Synapset dev, light and dark, phone and desktop
