# cover-letter-pdf-export — Tasks

- [x] 1.1 `libs/core`: `ExportPayload` as a union, `isLetterPayload`, `letterDate`, and the
      renderer port's request.
- [x] 1.2 `libs/resume-templates`: `LetterDocument` + `letter.css`, drawn by the export entry.
- [x] 1.3 `apps/api`: `POST /cover-letters/:id/export`, `letterExportCacheKey`, and one delivery
      path for both exports.
- [x] 1.4 `apps/web`: `exportCoverLetterPdf`, `DownloadLetterButton`, and `LetterSheet` drawing
      the shared document.
- [x] 1.5 Tests: the letter route's gates and cache, and the button's file name and refusal.
- [x] 1.6 A real two-page letter rendered in Chromium: page size, margins, text layer, fonts.
- [x] 2.1 `nx run-many -t test typecheck lint` and `openspec validate cover-letter-pdf-export --strict`.
