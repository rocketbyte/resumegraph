# cover-letter-editing — Tasks

- [x] 1.1 `libs/core`: `date` on the view, `CoverLetterEditSchema`, `letterPrintedDate`, and the
      prose helpers with their tests.
- [x] 1.2 `CoverLetterStore.update`, in the Firestore adapter (transactional) and the in-memory one.
- [x] 1.3 `PATCH /cover-letters/:id`, owner-scoped, validated and unmetered.
- [x] 1.4 The export prints the date the candidate set.
- [x] 1.5 `apps/web`: `updateCoverLetter`, `LetterEditor`, and the dialog's edit mode.
- [x] 1.6 Tests: the route's gates and that nothing is written, and the dialog's save.
- [x] 2.1 `nx run-many -t test typecheck lint` and `openspec validate cover-letter-editing --strict`.
