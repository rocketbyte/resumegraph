# document-archive

## Why

The library only grows. A candidate who has finished with an application has two choices for its
documents: keep them in the grid beside the ones they are working on, or delete them for good,
together with the interview answers and any cover letter. Neither fits a finished application,
which a candidate wants out of the way but may want back.

## What Changes

- A document can be **archived** from its card menu, and **restored** the same way. Archiving hides
  it from the library's default view. It deletes nothing: the resume, the posting, the answers, and
  any cover letter stay exactly as they were.
- The library's filter row gains a **more** control (three dots) that opens extra views. Its first
  entry is **Archived**, which shows only archived documents. The view is held in the address
  (`?view=archived`), like the other filters, so it survives a reload and can be linked.
- `PUT /runs/:id/archive` sets or clears the flag, owner-scoped. The run summary carries
  `archived_at`, so the library filters without another request.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `resume-library`: documents can be archived and restored, and the library shows archived
  documents only in their own view.

## Impact

- `libs/core`: `archived_at` on `RunRecord` and `RunSummary`, and `ArchiveRunRequestSchema`.
- `apps/api`: `PUT /runs/:id/archive`. The Firestore run store already writes a patch field and
  deletes it when it is cleared, so no adapter change is needed.
- `apps/web`: the card menu item, the filter row's more menu, and the client method.
- **PII:** none. The new field is a timestamp. Archived documents are deleted by the account's delete
  path exactly as before.
- **Zero LLM spend.**

## Non-goals

- Archiving in bulk, and archiving cover letters on their own.
- Excluding archived documents from other pickers. The cover-letter picker still lists every
  finished resume.
