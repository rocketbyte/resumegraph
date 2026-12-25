# application-documents — Design

## Where a link lives

```ts
ApplicationDocumentLink = { kind: 'resume' | 'cover_letter'; id: string; linked_at: string }
Application.documents: ApplicationDocumentLink[]   // ≤ 20, unique by (kind, id)
```

**On the application, not on the document.** The alternative — `application_ids` on `RunRecord`
and on cover letters — would touch two record types owned by other changes, and make every run
write a candidate for a link conflict. Links on the application are one array on one record the
tracker owns. The reverse question ("is this run tracked, and where?") is answered by an index read:

```
GET /applications/document-links
→ [{ kind, id, application_id, title, company, stage }]
```

computed by the store from non-archived applications (`array-contains`-free: the adapter reads the
owner's application summaries, which include `documents`, and flattens them). At the 2,000-
application cap this is one paged scan the library makes once per load, cached by the client, and
invalidated by any link mutation. A dedicated index collection would be a second copy to keep in
step; the scan is cheaper than the consistency.

`ApplicationSummary` gains `documents` (ids only), so the board's document glyphs need no second
read.

## Creating from a run

`POST /applications { from_run_id, stage? }`:

1. `RunStore.get(run_id, owner)` — a missing or foreign run is a 404.
2. If an application already links the run, return `200` with it (idempotent — a double press and
   the Review action racing the library menu both land on the same record).
3. Otherwise build the application from the run: `title = postedTitle(job_spec.title) ?? name`,
   `company = job_spec.company`, `posting_text = job_text`. Company is required and the spec's may
   be empty; when it is, the request **must** carry `company` (a `400` otherwise), and the web asks
   for it inline — one field — before sending. Never a placeholder like "—": a stored placeholder
   becomes the name in every list (the lesson of `postedTitle`). Link the run, and every letter of
   the run (`CoverLetterStore` listing on `run_id`).
4. Stage defaults to `applied` — a candidate tracking a resume they already made has, almost
   always, sent it. The dialog makes this one visible choice.

A run with no posting (from scratch) cannot seed an application: there is no job in it. The action
is not offered for one.

## Import

`POST /applications/import { runs: { run_id, company? }[] (1..50), stage }` performs step 3 for
each run not already linked, in one batched write, and returns
`{ created: id[], skipped: { run_id, reason }[] }`. Skipped runs are those already linked, foreign,
missing, without a posting, or without a company the request supplied — reported, not failed. The
dialog shows a company field inline on any row whose posting named none. The
dialog lists only tailored, finished, unlinked, non-archived runs; the server rechecks.

The one-time banner on Applications is dismissed per device; it appears only while unlinked
tailored runs exist.

## Tailoring from an application

`POST /runs` gains `application_id?`. When present:

- the application is read owner-scoped (404 otherwise);
- `job_text` = the request's job text if the candidate edited it in the intake, else the
  application's `posting_text`; an application with neither is a `400` ("paste the posting");
- the run is created and metered in the same transaction as today, and the link is written
  **after** the run commits. A failed link write does not fail the run: it is reported
  (`reportFailure`, process `run.analyze`, step `link_application`) and the Review step's "Track
  this application" — which is idempotent — repairs it.

The intake reads `?application=:id` and shows the posting from the application's summary view in
the job box with a caption ("From your Acme application"), editable. What it sends is
`application_id` and, only if edited, the edited text — the unedited posting is not sent back.

## Letters

`POST /runs/:id/cover-letter` (and the composer's run path) link the new letter to every application
that links the run — `findByDocument('resume', run_id)` — after the letter is stored, with the same
report-don't-fail rule. Letters from a pasted posting have no run and are linked by hand.

## Deleting

- `DELETE /runs/:id` calls `unlinkDocumentEverywhere(owner, 'resume', id)` — and, because deleting a
  run deletes its letters, each letter id as well.
- `DELETE /cover-letters/:id` calls it for the letter.
- A failed unlink after a successful delete is reported; the stale link is harmless (the Documents
  tab renders "This document was deleted" with Unlink) and the next link mutation on that
  application prunes links whose document is gone.

## The Documents tab

```
Documents                                              [Link a document]
 SENT · 2 Oct 2026                                     [Change]
  Senior Data Analyst — Acme (Atlas, English)   ⚠ Edited since you sent it   [Open]
  Letter — Acme                                                              [Open]
 RESUMES
  [thumb] Senior Data Analyst — Acme   ● 86% match   linked 2 Oct   [Open] [⋯ Unlink]
 COVER LETTERS
  [thumb] Letter — Acme                               linked 2 Oct   [Open] [⋯ Unlink]
 ─────────────────────────────────────────────────────────────────────────────
 No resume yet?   [✦ Tailor a resume for this job]   (shown when no resume is linked)
```

The picker reuses the library's list rows (`DocumentRow`), filtered to non-archived documents, with
search.

## Mark as applied

```ts
Application.submission?: {
  at: string                 // when it was sent (date chosen by the candidate, ≤ now)
  run_id: string
  cover_letter_id?: string
  template_id?: string       // the resume's template at the time — a label, not a copy
  language?: string
  recorded_at: string
}
```

`PUT /applications/:id/submission { run_id, cover_letter_id?, at?, asked? }`, where
`asked = { amount, currency, period }`:

1. Both documents must be the owner's (404 otherwise) and the run must be finished; unlinked ones
   are linked — sending implies it.
2. `applyStageChange(app, 'applied', at)` **unless** the application is already at or past Applied
   (a candidate recording what they sent after a screening call); the stage is then untouched.
3. When `asked` is sent, write it to `compensation.asked` (creating `compensation` with that
   currency and period if absent; refusing a currency or period that differs from existing
   compensation, which would compare unlike figures). The dialog prefills currency and period from
   the posted range, else the locale, and the amount from any ask already recorded.
4. Write `submission` and a `submitted` activity entry in the same transaction.

Re-recording replaces the submission (a candidate who picked the wrong letter fixes it);
`DELETE /applications/:id/submission` clears it without touching the stage. Deleting a document
that a submission names clears that id from the submission, like any link.

**No copy is kept.** The product does not store documents beyond the generated ones it already
holds. The tab is honest about that instead: when the run's `updated_at` is later than
`submission.recorded_at`, the Sent row says "Edited since you sent it". Zero renders, zero storage,
zero LLM.

## The chip

`DocumentCard`/`DocumentRow` and the cover-letter card render, when the link index has entries for
the document: a chip `Acme · Interviewing` (the first link; `+1` when there are more) that opens the
application. Stage is a label, not a colour.
