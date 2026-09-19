# cover-letter-composer — Tasks

## 1. Domain and agents

- [x] 1.1 `LetterNotesSchema`, the request schemas, and an optional `run_id` on letters.
- [x] 1.2 The writer takes notes as direction. The pipeline gains `readPosting` (job analyst only).

## 2. API

- [x] 2.1 Notes on `POST /runs/:id/cover-letter`.
- [x] 2.2 `POST /cover-letters` from a posting, grounded in the career profile, metered, and
      streamed.
- [x] 2.3 Letter stores tolerate a missing `run_id`, and never write `undefined`.
- [x] 2.4 Tests: notes reach the writer, the posting path, and refusal without a profile.

## 3. Web

- [x] 3.1 The letter sheet (US Letter, block format, fit to width).
- [x] 3.2 The composer modal: steps, the source list and posting tab, details, writing, letter,
      and motion.
- [x] 3.3 The page: form removed, a New cover letter lead, letters open in the modal, and the
      `?run=` and `?letter=` entry points.
- [x] 3.4 Tests for both paths, the entry points, and opening a letter.

## 4. Verification

- [x] 4.1 `nx run-many -t test typecheck lint -p core agents api web`.
- [x] 4.2 `openspec validate cover-letter-composer --strict`.
