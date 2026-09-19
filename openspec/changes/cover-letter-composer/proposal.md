# cover-letter-composer

## Why

The Cover letters page opens with a form: a résumé dropdown and a Generate button above the
library. It reads as a tool rather than a place to find letters, the dropdown lists résumés by title
only, and there is no way to start a letter from a job posting you have not tailored a résumé to,
nor to tell the writer who to address or what to lead with. A generated letter shows inline above
the list, as a card of paragraphs rather than a page.

## What Changes

- The page is the library only, laid out like the documents page. A **New cover letter** entry
  leads it, as "New resume" leads the documents.
- **The composer**, a modal in three visible steps:
  1. **Source**, either a tailored résumé chosen from a minimal list (title, match, date), or a
     pasted job posting.
  2. **Details**, both optional: who the letter is addressed to, and what to emphasize.
  3. **Letter**, a calm writing state, then the letter on a **US Letter sheet** in business block
     format: the candidate's name, the date, the recipient, the salutation, the body, and the
     sign-off.
- Opening a letter from the library shows the same sheet in the same modal.
- **Notes** travel to the writer as direction, never as evidence. They choose the addressee and which
  grounded experience leads.
- **From a posting:** `POST /cover-letters` takes a posting and optional notes, reads the posting
  with the job analyst alone, and writes a letter grounded in the candidate's **career profile**.
  Anything the profile cannot back is `still_missing`, exactly as for a run. It is metered like any
  letter.
- `POST /runs/:id/cover-letter` accepts the same optional notes. A letter's `run_id` becomes
  optional, because a letter from a posting has no run.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cover-letter`: letters can be grounded in the career profile when written from a posting, notes
  steer them without grounding them, and the section's flow becomes the composer.

## Impact

- `libs/core`: `LetterNotesSchema`, the two request schemas, and an optional `run_id` on the letter.
- `libs/agents`: the writer takes optional notes. The pipeline gains `readPosting` (the job analyst
  alone).
- `apps/api`: `POST /cover-letters`, notes on the run route, and letter stores that tolerate a
  missing `run_id`.
- `apps/web`: the composer, the letter sheet, and the page without its form.
- **PII:** the pasted posting and the notes are sent to the model and are **not stored**. Only the
  letter is saved, as today, and it is deleted by the account's delete path and by its own delete.
- **LLM spend:** a letter from a posting makes two calls (the job analyst and the writer), metered as
  one letter. A letter from a résumé is unchanged.
