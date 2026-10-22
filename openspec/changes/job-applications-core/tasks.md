# job-applications-core — Tasks

## 1. Domain (libs/core)

- [x] 1.1 `libs/core`: `application.ts` — `ApplicationStageSchema`, `PIPELINE_STAGES`,
      `CLOSED_STAGES`, `WorkModeSchema`, `EmploymentTypeSchema`, `ApplicationSourceSchema`,
      `CompensationSchema` (ISO 4217 regex, integer amounts, min ≤ max refinement),
      `StageEntrySchema`, `ApplicationSchema`, `ApplicationSummarySchema` (the projection without
      free text) and `toApplicationSummary`.
- [x] 1.2 `libs/core`: `applyStageChange(app, to, at, now)` — history append with the
      keep-first cap of 50, `applied_at` on first entry to `applied` or later, `closed_at` set and
      cleared, the no-op, and the future/before-creation refusals as a typed error.
- [x] 1.3 `libs/core`: unit tests for 1.1–1.2 — reversed range, https-only link, skip to
      interviewing, close and reopen, backdating, future date, no-op, fifty-first entry.
- [x] 1.4 `libs/core`: `ActivityEntrySchema` (`created` | `stage_changed` | `note`, `owner_id` on
      every entry, `edited_at`), the note length bound, and `applications-contract.ts` with the
      request/response schemas for every route in `design.md`.
- [x] 1.5 `libs/core`: `ports/application-store.ts` and `ApplicationVersionConflictError`,
      `ApplicationLimitError`; export from the ports barrel.
- [x] 1.6 `libs/core`: `DATA_INVENTORY` entries for `applications` and `application_activity`;
      update `docs/data-protection.md` where the inventory test requires it.

## 2. Store (apps/api)

- [x] 2.1 `apps/api`: `adapters/firestore-application-store.ts` — create, get, list page with
      cursor, update with the version check inside a transaction and the activity write in the same
      transaction, count of non-archived.
- [x] 2.2 `apps/api`: notes (add, edit, remove) and the paged activity read; `remove` deleting the
      activity entries before the record; `removeAllForOwner` / `removeAllActivityForOwner`.
- [x] 2.3 `apps/api`: the in-memory store in `dev/memory.ts` with the same behaviour, and a shared
      contract test run against both (emulator for Firestore).
- [x] 2.4 `apps/api`: `firestore.indexes.json` — `applications(owner_id, archived_at, updated_at
desc)` and `application_activity(owner_id, application_id, at desc)`.

## 3. API (apps/api)

- [x] 3.1 `apps/api`: `routes/applications.ts` — list, create (with the 2,000 cap), get, patch
      (version), stage, archive, delete; wire in `composition.ts`.
- [x] 3.2 `apps/api`: activity read and the three note routes.
- [x] 3.3 `apps/api`: `onError` branches for the conflict (412 with current version and `ETag`), 428
      for a missing `If-Match`, and the limit error; add the conflict to `EXPECTED_OUTCOMES`.
- [x] 3.4 `apps/api`: route tests — owner scoping (another owner is a 404), guest refused, listing
      without free text, archived listing, conflict, stage no-op, cap.
- [x] 3.5 `apps/api`: eraser entries for both stores and the export section; extend
      `retention.spec.ts` and `account/deletion.spec.ts`.
- [x] 3.6 `apps/api`: extend `trace-shape.spec.ts` — application spans carry ids, stages and
      counts only.

## 4. Client (apps/web)

- [x] 4.1 `apps/web`: `api.ts` methods for every route, typed from the core contract, with the
      412 surfaced as a typed conflict; `If-Match` from the last `ETag`.

## 5. Check

- [x] 5.1 `pnpm nx run-many -t test,typecheck,lint -p core api web` and `pnpm nx format:check`.
