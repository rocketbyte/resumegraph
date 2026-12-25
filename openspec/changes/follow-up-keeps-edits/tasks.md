## 1. Moving the edits (`libs/core`)

- [ ] 1.1 `libs/core`: write the failing unit tests for the `template-editing` scenarios: roles in another order, edited summary, untouched role, skills group left out, hidden and reordered roles, a changed addition when the number of roles differs, a formatted bullet that now reads differently, the new answer in an edited role, and the sentence already stated. Each asserts the resume the candidate sees (`shownResume`), not the overlay's shape
- [ ] 1.2 `libs/core`: pair base entries between two results (D2) and move `set`, `reorder`, `hide` and format paths through the pairing, including paths into additions. The order, summary, untouched, hidden and addition tests pass
- [ ] 1.3 `libs/core`: add the new answers' bullets to an edited role (D3), and keep an edited entry with no pair as an addition (D4). All tests from 1.1 pass

## 2. All or nothing (`apps/api`)

- [ ] 2.1 `apps/api`: write the failing route tests in `runs.spec.ts`: a follow-up on an edited resume shows the edits and the new bullet under the right employer; a failed follow-up leaves the run `done`, with its answers unchanged and its question still offered; an edit saved during the rewrite is kept; a `failed` run with a result ends `done`
- [ ] 2.2 `apps/api`: in `routes/runs/write.ts`, store nothing in `prepare` for a run with a result, and on success read the run again, move the overlay, merge the answers and store everything in one update (D5). The tests from 2.1 pass, and the existing first-interview, retry and unattended tests pass unchanged
- [ ] 2.3 `apps/api`: on failure leave a finished run as it is and record `run.write` with `retry: 'resend'` (D6). Update the `run.write` row of the retry table in `apps/api/README.md`. The failed follow-up test checks the record

## 3. Trying again (`apps/web`)

- [ ] 3.1 `apps/web`: in `useRun`, "Try again" after a failed follow-up reads the run, then opens the resume or resends the same answers (D6). One test in `InterviewLauncher.spec.tsx` covers the resend and one the dropped connection
- [ ] 3.2 `apps/web`: say in the offer that the candidate's own changes stay, and in a follow-up's failure that the resume has not changed, in `messages/en.json` and `messages/es.json`. Checked by reading both screens in both languages

## 4. Verify

- [ ] 4.1 `core`, `api`, `web`: `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `pnpm exec tsc -b apps/web/tsconfig.spec.json` and `pnpm nx format:check` pass
- [ ] 4.2 `apps/web`, `apps/api`: in a browser, with the API built in-process on the in-memory store and a **fake model** (no paid call): edit a role, answer a follow-up about it, and see both the edit and the new bullet in the preview, the editor and the text export; then make the model fail, see the unchanged resume still open from the library, and try again. Screenshots saved
- [ ] 4.3 `openspec validate follow-up-keeps-edits --strict` passes
