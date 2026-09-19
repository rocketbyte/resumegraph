# document-archive — Design

## Decisions

### 1. A timestamp on the run, not a status

`archived_at?: string` on the run record. Archiving is about how the candidate files a document,
and it is independent of the run's lifecycle. A run can be archived in any status, and restoring it
must bring back the same status. A status value would have to overwrite `done` or `failed` and
remember it. Absent means not archived, so no migration is needed.

### 2. One route that sets or clears

`PUT /runs/:id/archive { archived: boolean }` is idempotent, and it answers with the summary's new
`archived_at` (or `null`). This follows the rename route's shape: an owner check first, the same
404 for missing and foreign runs, and a strict body.

### 3. Filtering stays client-side

The listing already returns every summary, and the library already filters it in the browser. The
default view hides archived documents. `?view=archived` shows only archived documents, and the
origin filter and search still apply inside it.

### 4. The more menu

A three-dots button beside the origin filter opens a menu of extra views. It reuses the card
menu's styles and dismissal. With the archived view active, the button shows that it is active, and
the page heading says so and offers the way back.
