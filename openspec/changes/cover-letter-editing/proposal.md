# cover-letter-editing

## Why

A written letter is final. A candidate who wants a different greeting, a tightened paragraph or
the date they will actually send it on has two options: copy the text out and finish it elsewhere,
or write a new letter — which spends an allowance on a model call to fix a word.

## What Changes

- **An "Edit" button** in the letter's dialog turns the page into a form and back.
- The form has three fields: the **name** the letter is signed with, the **date** it carries, and
  the **letter itself**, as one block of prose in a text area sized to hold a letter.
  - One block rather than a field per paragraph: rewriting a letter means merging two paragraphs
    and splitting another, which a fixed set of fields cannot express. The first block is the
    greeting and the last is the sign-off, as the letter reads on the page.
  - What the block cannot say — the recipient — is kept as it was, and an emptied letter keeps the
    text it had rather than being stored as nothing.
- **`PATCH /cover-letters/:id`** stores the letter and the date. Owner-scoped, validated against
  the letter schema, and **unmetered**: editing is typing, it makes no model call, and it may be
  repeated as often as the candidate likes.
- The date a letter is **printed** with is the one set, else the day it was written. The download
  renders the stored letter, so an edited letter downloads as edited.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cover-letter`: a stored letter can be revised by its owner, without a model call.

## Impact

- `libs/core`: `date` on the stored view, `CoverLetterEditSchema`, `letterPrintedDate`,
  `letterBodyText` / `letterFromBodyText`, and `CoverLetterStore.update`.
- `apps/api`: the `PATCH` route, and both store adapters.
- `apps/web`: `LetterEditor`, the dialog's edit mode, and `updateCoverLetter`.
- **PII.** The edited text is the same personal data the written letter was, stored in the same
  owner-scoped collection under the same retention. An edit changes the export's cache key, so a
  download after an edit renders the edited letter rather than serving the old file.
- **Zero LLM spend** — that is the point of the change.
