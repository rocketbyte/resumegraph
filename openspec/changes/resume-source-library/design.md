# Design: resume-source-library

## Context

`resume-ingestion` (#9) established the intake boundary: `POST /intake/resume` accepts a paste or
an upload, writes the original bytes to `resumes/{owner}/{uuid}` through `ResumeFileStore`,
extracts text with `unpdf` (local, no model), and returns `{ resume_ref, resume_text }`. The web
app uses `resume_text` to create a run and **discards `resume_ref`** — so the stored original is
write-only in practice.

This change makes those originals addressable. It is deliberately small: a metadata record beside
each stored blob, a list endpoint over it, a third intake variant that resolves a record back to
text, and an intake panel that offers the three most recent instead of a paste box.

## Goals / Non-Goals

**Goals**

- Start a tailoring from a resume the candidate already provided, without re-uploading.
- Name the documents well enough to choose between them ("Senior Product Designer.pdf"), from data
  the upload already carries.
- Add no LLM cost and no second copy of resume text.
- Remove the paste box from the intake panel without touching the API contract.

**Non-Goals**

- Managing the library (rename/delete/preview) — deletion is `pii-retention-deletion` (#21).
- Paging or search over more than the three most recent.
- Any change to run creation, metering, the pipeline, or the interview.

## Where the data lives

Two stores, each holding what it is good at:

| Fact                                    | Store                                  | Why                                                                   |
| --------------------------------------- | -------------------------------------- | --------------------------------------------------------------------- |
| the resume **bytes**                    | Cloud Storage `resumes/{owner}/{uuid}` | already written by #9; stays the single copy                          |
| filename, content type, created-at, ref | Firestore `resume_sources`             | listable, orderable, owner-scoped — none of which a blob key supports |
| resume **text**                         | _nowhere new_                          | re-extracted on demand; duplicating it would double the PII surface   |

Not storing the extracted text is the load-bearing decision. Re-extraction costs one blob read and
a local `unpdf` parse — no model call — so the cheap thing and the private thing are the same
thing. It also means retention has exactly one copy of the resume to delete (the blob), plus a
metadata row.

`SourceResumeStore` (new port, `libs/core/src/lib/ports/source-resume-store.ts`):

```ts
record(input: { owner_id; resume_ref; filename?; content_type }): Promise<SourceResume>;
listByOwner(owner_id: string, limit: number): Promise<SourceResume[]>; // newest first
getById(owner_id: string, id: string): Promise<StoredSourceResume | null>; // null when not owned
```

`SourceResume` is the summary the API returns — `{ id, filename?, content_type, created_at }`. It
carries **no** `resume_ref`: the storage key is a server-side detail, and exposing it would invite
a client to address blobs directly. `StoredSourceResume` (server-only) adds the ref.

Ownership follows the established shape: `getById` takes the owner and returns `null` on a
mismatch, so a wrong-owner id is indistinguishable from a missing one — the same posture
`CoverLetterStore` (#18) uses.

## Intake gains a third variant

`ResumeIntakeRequestSchema` becomes a three-way union — paste, upload, and:

```ts
ResumeSelectionSchema = z.object({ resume_id: z.string().min(1) });
```

`POST /intake/resume`:

- **paste / upload** (unchanged behavior): store bytes → **record** a source entry → return
  `{ resume_ref, resume_text, resume_id }`. `resume_id` is additive; existing clients ignore it.
- **selection** (new): `getById(owner, resume_id)` → 404 when absent or owned by another user →
  read the blob → extract → return the same three fields, with the **same** `resume_ref` and
  **no** new blob and **no** new record. Re-selecting the same resume five times leaves one blob
  and one row.

A missing blob behind a live record (a hand-deleted object) is a 404, not a 500: the record is
stale, and the candidate's remedy is to upload again.

`GET /resumes/sources?limit=3` returns the summaries, newest first. `limit` defaults to 3 and is
clamped server-side (1–10) so the cap does not depend on the client asking nicely.

Filenames are echoed back to their owner only, and are stored as given except for a length cap;
they are display data, never used to build a storage key (keys stay UUIDs, so a hostile filename
cannot traverse or collide).

## Intake panel (`tailoring-ux` MODIFIED)

```
Your resume
┌─────────────────────────┐
│      ⬆  Upload …        │   Dropzone (unchanged)
└─────────────────────────┘
────  OR SELECT EXISTING  ────
( ✓ Senior Product Designer.pdf )   ← chips, most recent first, max 3
(   General Portfolio 2024.pdf  )
(   UX Researcher V2.pdf        )
```

- The chips are a **single-select radio group** (`role="radiogroup"`), not buttons: exactly one
  resume feeds a run, and the selected one is announced as selected rather than shown only by
  color. Keyboard: arrow keys move within the group, the group is one tab stop.
- Selecting a chip clears a chosen file, and choosing a file clears the selection — the two inputs
  are alternatives, and leaving both lit would leave the submit ambiguous.
- Continue stays gated on "a resume **and** a job description", with "a resume" now meaning a file
  **or** a selection.
- The list is absent entirely for a first-time user (no entries) — no empty state, no divider. The
  panel then reads exactly as it does today, minus the paste box.
- A failed list load is silent: the section is omitted and uploading still works. A resume picker
  that cannot load is a missing convenience, not an error worth blocking intake with.

The paste `Textarea` and the "or paste it" divider are deleted. `IntakePanel` submits
`{ resume_id }` when a chip is selected and the base64 upload otherwise; `useRun` is unchanged,
because the intake response shape it consumes is unchanged.

## Alternatives considered

- **Reuse `GET /runs` (the tailored library) as the picker.** Rejected: `RunSummary`/`RunView`
  carry no resume text by design (#17), so a run cannot seed a new run without widening those
  contracts — the exact PII widening they were written to prevent.
- **Store `resume_text` on the `resume_sources` row.** Rejected: a second copy of the most
  sensitive field, for a saving of one blob read and a local parse. Retention would then have two
  copies to chase.
- **List Cloud Storage keys instead of a Firestore collection.** Rejected: keys are UUIDs, so the
  list would be unlabeled ("resumes/u1/8f3a…"), and blob listing gives no ordering guarantee worth
  relying on.
- **Client-side recents in `localStorage`.** Rejected: puts resume text on the device, outside the
  server-side PII boundary and outside any delete path, and does not follow the user to a second
  browser.

## Risks

- **Stale rows** if a blob is removed out of band. Bounded by the 404 above; retention (#21) will
  delete row and blob together.
- **Firestore index**: `resume_sources` needs a composite index on `(owner_id, created_at desc)`.
  Added with the collection's rules in the same task, so the first production list does not fail.
