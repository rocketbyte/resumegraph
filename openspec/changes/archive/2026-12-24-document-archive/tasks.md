# document-archive — Tasks

## 1. Domain (libs/core)

- [x] 1.1 `archived_at` on `RunRecord` and `RunSummary`, projected by `toRunSummary`.
- [x] 1.2 `ArchiveRunRequestSchema` (`{ archived: boolean }`, strict).

## 2. API (apps/api)

- [x] 2.1 `PUT /runs/:id/archive`: owner check, set or clear, answer `{ archived_at }`.
- [x] 2.2 Tests: archive and restore, foreign run refused, listing carries the field.

## 3. Web (apps/web)

- [x] 3.1 `ResumeClient.archiveRun`.
- [x] 3.2 Card menu: Archive or Restore.
- [x] 3.3 Filter row: a more menu with Archived, held in `?view=archived`. The default view hides
      archived documents.
- [x] 3.4 Tests: archiving hides the card, and the archived view lists it.

## 4. Verification

- [x] 4.1 `nx run-many -t test typecheck lint` for `core`, `api` and `web`.
- [x] 4.2 `openspec validate document-archive --strict`.
