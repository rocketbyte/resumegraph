# library-real-thumbnails

## Why

A library card shows a drawing of its template, so two resumes in the same template look identical
and a candidate still reads titles to tell them apart. The card should show the resume itself.

## What Changes

- **Each finished resume's card shows its own first page**, as the template draws it with the
  candidate's text, edits, style and photo, scaled to the card. Until it has loaded — and for a
  resume with no document yet (an unfinished interview, a failed run) — the card shows the
  template drawing it shows today.
- **The listing stays summary-only.** The card fetches its one resume through the endpoint the
  editor already uses, only once the card is on screen, and draws it in the candidate's own
  browser. Nothing is rasterized or stored.
- **Requests only when needed.** The listing carries each resume's `updated_at`; a card reads its
  resume again only when that changed, keeps it in memory for the tab, shares one request between
  readers, reads at most three at a time, and reads nothing when the browser is saving data. The
  card shows the top of the page, the part that tells resumes apart.
- The drawing is decoration: hidden from assistive technology, unfocusable and unclickable; the
  card's title link still opens the resume.

## Non-goals

- Server-rendered images of resumes. They would need the render service for every edit and store a
  picture of personal data; the browser already has both the template and the document.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `resume-library`: an entry shows its resume's own first page; a resume's content may also be
  fetched by its owner's library to draw that page.

## Impact

- `apps/web`: `DocumentCard` and a lazily loaded `ResumeThumbnail` (resumekit's template, read only).
- `libs/core`: `RunSummary.updated_at` (optional). `apps/api`: both run stores list it, Firestore
  reading it beside the stored summary (`select('summary', 'updated_at')`) so an autosave costs no
  extra write. No new endpoint, no model call, no metering.
- **PII:** none new. The owner's browser fetches the owner's own resume, as opening it does; the
  listing response is unchanged and nothing derived from the document is stored or logged.
