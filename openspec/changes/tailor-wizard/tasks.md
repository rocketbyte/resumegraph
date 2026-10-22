## 1. Requirements projection (libs/core, apps/api)

- [x] 1.1 libs/core: add `RequirementViewSchema` `{ id, text, priority, evidence }`, an optional `requirements` on `CreateRunResponseSchema`, and the pure `requirementsOf(spec, gap)` beside `summarizeJob` — never carrying `resume_proof`; unit test the projection (order kept, evidence mapped, no résumé text)
- [x] 1.2 apps/api: `POST /runs` includes `requirements`; extend the create-run route test to assert it is present and carries no résumé text

## 2. Foundations (apps/web)

- [x] 2.1 apps/web: add `motion` and `partial-json`; confirm `motion` lands only in the lazy wizard chunk
- [x] 2.2 apps/web: `useRun` exposes `requirements` from the create-run response and the intake's extracted source text (the writer stream is already accumulated in `progress`), without changing its existing behaviour or tests
- [x] 2.3 apps/web: `streamedResume(text)` — the largest readable `TailoredResume` from a partial stream (closed strings only), keeping the previous state on a parse failure; unit test it on truncated real-shaped output

## 3. Wizard frame (apps/web)

- [x] 3.1 apps/web: `features/tailor-wizard/TailorWizard.tsx` — full-screen frame entering from the right, step derivation from `useRun` + local pre-run step, direction-aware step transitions, progress indicator, Back before the run, leave with confirmation after it, `MotionConfig reducedMotion="user"`, focus to each step heading and a live region
- [x] 3.2 apps/web: mount it outside the shell for `/resumes/new` (and resuming a run's interview) in `AppShell`, and for `/try/tailor` in `GuestApp`

## 4. Steps (apps/web)

- [x] 4.1 apps/web: Résumé step — career record (default), upload (react-dropzone), type it in; exactly one source; Next gated
- [x] 4.2 apps/web: Job step — posting field, application caption and unedited-posting rule; starting the run gated on a posting
- [x] 4.3 apps/web: Analysis step — the source résumé laid out line by line while waiting (indeterminate, no numbers), then requirements settling into met / partial / missing with the report's score; Continue to coach
- [x] 4.4 apps/web: Coaching step — the existing interview card logic (Question N of M, role attribution, back, one batched submission), restyled for the wizard
- [x] 4.5 apps/web: Building step — the résumé assembling from the parsed stream, or from the result in reading order when the stream did not carry it; then the Template step; failure shows the error and retry
- [x] 4.6 apps/web: Template step — `TemplateDocument` at preview scale, the catalog rail switching templates and saving the presentation, the audit (scores, changes, still missing), Track/Open application, Open my résumé into the preview

## 5. Retire the workspace and verify (apps/web)

- [x] 5.1 apps/web: remove `TailorWorkspace` and its now-unused pieces; move its behaviour scenarios to wizard tests at the screen level (intake gating, one batch of answers, the finish offers, guest finishing without download)
- [x] 5.2 apps/web: run `nx run-many -t test,typecheck,lint -p core api web`, `tsc -b apps/web/tsconfig.spec.json` and `nx format:check`; drive the whole wizard in a browser as a guest and as an account against the local API with the fake model, at desktop and phone widths and with reduced motion
