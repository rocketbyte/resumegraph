# application-documents — Tasks

## 1. Domain (libs/core)

- [x] 1.1 `libs/core`: `ApplicationDocumentLinkSchema`, `documents` on the application and its
      summary (≤ 20, unique by kind+id), `DocumentLinkIndexEntrySchema`, the `document_linked` /
      `document_unlinked` activity kinds.
- [x] 1.2 `libs/core`: `applicationFromRun(run, company?)` — pure; role via `postedTitle`, company
      from the spec or the argument, posting from `job_text`; typed refusals for no posting / no
      company. Unit tests.
- [x] 1.3 `libs/core`: contract schemas for link/unlink, `from_run_id`, import (`runs[]` ≤ 50,
      result with skip reasons), `application_id` on the create-run request.
- [x] 1.4 `libs/core`: `SubmissionSchema` and the `submitted` activity kind; contract schemas for
      `PUT`/`DELETE /applications/:id/submission`.
- [x] 1.5 `libs/core`: link rules as pure functions (`withDocument`, `withoutDocument`), applied
      through the existing store's `mutate`/`list` — no new port methods. The reverse lookups
      (`applicationsHolding`, `unlinkDocumentEverywhere`, `documentLinkIndex`) live in
      `apps/api/src/routes/application-links.ts`, a bounded scan at the account cap.

## 2. API (apps/api)

- [x] 2.1 `apps/api`: links written in the store's transactional `mutate` (cap enforced by
      `withDocument`) for both the Firestore and in-memory stores; records from before #125 read
      as holding no documents (`toApplicationView`).
- [x] 2.2 `apps/api`: `PUT /applications/:id/documents`, `DELETE /applications/:id/documents/:kind/:docId`
      (ownership check through `RunStore`/`CoverLetterStore`), `GET /applications/document-links`.
- [x] 2.3 `apps/api`: `POST /applications` with `from_run_id` (idempotent, links run + letters) and
      `POST /applications/import`.
- [x] 2.4 `apps/api`: `POST /runs` with `application_id` — posting from the application, metering
      unchanged, post-commit link with `reportFailure` on failure.
- [x] 2.5 `apps/api`: letters inherit links after store; run and letter deletes unlink everywhere;
      failures reported.
- [x] 2.6 `apps/api`: `PUT`/`DELETE /applications/:id/submission` — ownership and finished-run
      checks, link-if-needed, stage rule (untouched at or past Applied), activity and the optional ask
      in the same transaction (currency/period must match existing compensation); document deletes clear the submission's ids.
- [x] 2.7 `apps/api`: route tests — foreign document refused, idempotent create-from-run, submission stage rule and no storage write beyond the record, no-company
      refusal, import skip reasons, run from application meters once, failed link does not fail the
      run, deletes unlink, the index carries no free text.

## 3. Web (apps/web)

- [x] 3.1 `apps/web`: link index hook (cached, invalidated on link mutations); chip on
      `DocumentCard`, `DocumentRow` and cover-letter cards.
- [x] 3.2 `apps/web`: card menu and saved-resume page — Track this application / Open application
      (company prompt when needed).
- [x] 3.3 `apps/web`: Documents tab — resumes and letters sections, Open/Unlink, deleted state,
      Link a document picker reusing `DocumentRow`, Tailor CTA when no resume.
- [x] 3.4 `apps/web`: intake application mode (`?application=`) — caption, edited-only job text;
      Review step action.
- [x] 3.5 `apps/web`: import dialog (pre-selected rows, one stage, inline company), empty-state
      action and dismissible banner (per device, try/catch storage).
- [x] 3.6 `apps/web`: analysed Posting tab via `GET /runs/:id/job` for the linked run.
- [x] 3.7 `apps/web`: Mark as applied dialog (asked-salary field, currency/period prefilled), the non-blocking offer after a board move to Applied,
      the Sent section with "Edited since you sent it".
- [x] 3.8 `apps/web`: document glyphs on board cards and list rows; i18n en/es; component tests.

## 4. Check

- [x] 4.1 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `pnpm exec tsc -b
apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
