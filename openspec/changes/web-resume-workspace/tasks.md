# Tasks: web-resume-workspace

## 1. Server: owner-scoped run list (libs/core, apps/api)

- [x] 1.1 `libs/core`: add `RunSummary` Zod schema (`id`, `created_at`, `target_role?`,
      `match_score?`, `status`); add `listByOwner(ownerId)` to the `RunStore` port
- [x] 1.2 `apps/api`: implement `listByOwner` in the Firestore `RunStore` adapter and the
      in-memory fake (owner-scoped, newest first)
- [x] 1.3 `apps/api` `routes/runs.ts`: `GET /runs` → owner-scoped `RunSummary[]`, 401 when
      unauthenticated; never returns text/answers

## 2. Web API client (apps/web)

- [x] 2.1 `src/api.ts`: add `listRuns()` typed as `RunSummary[]` over `@cvgs/core`, auth header

## 3. Tailoring workspace (apps/web)

- [x] 3.1 `features/tailor/Workspace.tsx`: stepper container mapping `useRun` phases → Upload /
      Interview / Review (reuse `useRun` + SSE unchanged)
- [x] 3.2 `features/tailor/UploadStep.tsx`: `Dropzone` + paste fallback + job `Textarea`, gated
      Continue, file preview/replace
- [x] 3.3 `features/tailor/InterviewStep.tsx`: one-question cards, progress, Back/Next, batch submit
- [x] 3.4 `features/tailor/ReviewStep.tsx`: ATS-ready document render of `ResumeObject`, match-score
      `Badge`, change audit + `still_missing`, copy-as-text/markdown affordance
- [x] 3.5 Remove the flow's own header auth control (shell owns it); keep 401→signed-out surfacing

## 4. Resumes library (apps/web)

- [x] 4.1 `routes/Resumes.tsx`: list from `listRuns()` (role, score, date, status), newest first,
      empty state, "Tailor a new resume" entry — replaces the #16 placeholder
- [x] 4.2 Selecting an entry opens its review via `GET /runs/:id`

## 5. Tests

- [x] 5.1 `apps/api`: `GET /runs` owner-scoping; summaries only (no text/answers); 401 unauth;
      order newest first
- [x] 5.2 `apps/web`: workspace stepper maps phases to steps; Continue gating with dropzone/paste
- [x] 5.3 `apps/web`: Resumes list renders summaries, empty state, open-entry fetches the run
- [x] 5.4 `apps/web`: review renders ATS document + audit; copy affordance present; existing
      `useRun`/SSE tests stay green

## 6. Validate

- [x] 6.1 `nx run-many -t typecheck lint test build` green
- [x] 6.2 `openspec validate web-resume-workspace --strict` passes
