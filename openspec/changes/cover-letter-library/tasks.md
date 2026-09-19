# cover-letter-library — Tasks

## 1. Domain and API

- [x] 1.1 `archived_at` on `CoverLetterSummary`. `ArchiveRequestSchema`, shared.
- [x] 1.2 `CoverLetterStore.setArchived` / `remove` (Firestore and in-memory).
- [x] 1.3 `PUT /cover-letters/:id/archive`, `DELETE /cover-letters/:id`, with tests.

## 2. Web

- [x] 2.1 Shared `LayoutToggle`, `useLibraryLayout` and `LibraryGroups`; Documents uses them.
- [x] 2.2 `CoverLetterCard`, `CoverLetterRow`, `CoverLetterMenu`.
- [x] 2.3 The cover-letters page: toggle, groups, the Archived view, inline open.
- [x] 2.4 Tests: archive moves a letter to Archived, delete confirms, and the toggle.

## 3. Verification

- [x] 3.1 `nx run-many -t test typecheck lint -p core api web`.
- [x] 3.2 `openspec validate cover-letter-library --strict`.
