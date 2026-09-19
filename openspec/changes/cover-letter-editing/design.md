# cover-letter-editing — Design

## 1. Stored, not local

The edit could have lived in the dialog and been passed to the export. It is stored instead:
the letters list, the copy button and the download all read the stored letter, and a letter that
looked edited on screen but downloaded as written would be the worst of the two.

That makes `PATCH /cover-letters/:id` the whole server change. It takes the letter and the date,
validates both against the schema that the writer's output is validated against, and is owner-
scoped like every other read of the collection: missing and another account's are one answer.

## 2. Unmetered by construction

The route never touches `deps.meter` or `deps.pipeline`, so there is no path from it to a model
call, and `cover-letters.spec.ts` asserts the fake LLM was never called. Nothing about revising a
letter is billable.

## 3. Prose in, letter out

`letterBodyText` / `letterFromBodyText` are pure and live in `libs/core` with their own tests,
because this is the one place a candidate's typing becomes a structured letter and the structure
is what the page and the PDF are drawn from.

The rule is the letter's own shape: first block the greeting, last the sign-off, the rest the
body. What the block cannot express is carried over from the letter being edited — the recipient,
and any part the candidate emptied — so an edit can never store a letter with no paragraphs,
which the schema does not allow and a page cannot draw.

## 4. The date

Stored as its own optional field rather than by moving `created_at`, which records when the
letter was written and is what the list is ordered by. `letterPrintedDate` is the one place the
two are resolved, and both the page and the export read it.
