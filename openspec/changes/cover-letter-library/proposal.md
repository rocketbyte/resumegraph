# cover-letter-library

## Why

Documents can now be read as a grid or a list, grouped by date, archived, and viewed in an Archived
view. Cover letters have none of that. They are a plain list of buttons under the generate panel,
with no way to archive or delete a letter and no grouping. The two libraries sit next to each other
in the sidebar and behave differently.

## What Changes

- The cover-letter list takes the Documents library's shape: a grid/list toggle (remembered per
  device, and a list above eight letters), date groups, compact cards and aligned rows, and a
  three-dots views menu with an **Archived** view held in `?view=archived`.
- Each letter has a menu: Open, Open resume (the document it was written from), Archive or
  Restore, and Delete, which asks for confirmation.
- `PUT /cover-letters/:id/archive` and `DELETE /cover-letters/:id`, both owner-scoped. The letter
  summary carries `archived_at`.
- The layout toggle, the remembered layout, and the grouped rendering become shared library pieces
  that both pages use.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cover-letter`: letters can be archived, restored and deleted, and the list is laid out and
  grouped like the documents library.

## Impact

- `libs/core`: `archived_at` on `CoverLetterSummary`. `CoverLetterStore.setArchived` and
  `remove`. `ArchiveRunRequestSchema` becomes `ArchiveRequestSchema`, shared by both routes.
- `apps/api`: two routes, and both letter stores (Firestore and in-memory).
- `apps/web`: the cover-letters page, its card, row and menu, and the shared library pieces.
- **PII:** deleting a letter removes its text, which reduces what is held. Archiving adds a
  timestamp. **Zero LLM spend.**
