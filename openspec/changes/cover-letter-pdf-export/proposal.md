# cover-letter-pdf-export

## Why

A cover letter can only leave the product as text on the clipboard. It is shown as the page it
will be sent as, and there is no way to get that page as a file — while a resume has had a real
PDF export since `pdf-export`.

## What Changes

- **A "Download PDF" button** beside "Copy as text", on the letter a composer has just written
  and on any saved letter opened from the list.
- **`POST /cover-letters/:id/export`** returns the letter as a PDF, through the same gates the
  resume export already has: authenticated, owner-scoped (missing and another account's are both
  `not_found`), `template_export` on the server, and unmetered — no model call happens.
- **One renderer, one document.** The letter's page moves into `libs/resume-templates` as
  `LetterDocument`, drawn by the letter view on screen AND by the export bundle. The renderer
  port's request becomes the export payload, which is now a resume or a letter.
- **The letter needs no paginator** — it is one flowing column — so the bundle waits only for its
  fonts and the page breaks are the browser's, with the margins carried by an `@page` rule so a
  second sheet has them too.
- The letter is set in a **bundled face** (Gelasio) rather than the app's own serif, so the file
  is drawn in a supplied font rather than in whatever the render host has installed.
- The date line is written once, by `letterDate`, in English and in UTC, so the file does not
  depend on where it is rendered.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cover-letter`: a letter can be downloaded as a PDF.

## Impact

- `libs/core`: `ExportPayload` becomes a union; `letterDate`; the renderer port's request.
- `libs/resume-templates`: `letter/LetterDocument.tsx` and `letter/letter.css`; the export entry
  draws either document.
- `apps/api`: `POST /cover-letters/:id/export`, a shared delivery path for both exports, and a
  letter cache key.
- `apps/web`: `DownloadLetterButton`, `exportCoverLetterPdf`, and `LetterSheet` drawing the
  shared document.
- **PII.** The file restates the candidate's experience. It is stored exactly as a resume export
  is — private, owner-scoped `exports/{uid}/`, 30-day TTL, `cache-control: no-store`, streamed
  over the authenticated request and never behind a signed URL. Deleting a letter does not
  delete an already-rendered file; it expires with its TTL, which is the rule resume exports
  already follow.
- **Zero LLM spend.**
