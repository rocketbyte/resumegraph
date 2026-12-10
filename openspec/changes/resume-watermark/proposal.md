# resume-watermark

## Why

A free account can design a resume but cannot download it: `POST /runs/:id/export` answers 403
without `template_export`. A candidate who never sees their resume as a file has little reason to
pay for one. Downloading with a visible Resume Graph mark lets every account leave with a usable
PDF, and makes the clean file the thing a plan sells.

Candidates also ask to mark their own copies ("Draft", "Confidential") before sending them for
review.

resumekit adds watermarks to every document (`presentation.watermark` for the candidate,
`watermarks` for a host, painted as pictures so no PDF text layer carries them). This change is the
host side.

## What Changes

- **Free accounts download a watermarked PDF.** An account without `template_export` exports its
  resume and cover letters with the brand mark ("Made with Resume Graph") over every page. With
  `template_export` the file is clean. Plain-text export stays gated: text cannot carry a mark.
- **The server decides the mark, every time.** The export route builds the payload's `watermarks`
  from the account's plan at render time. The mark's text, position, colour and opacity are
  constants in `libs/core`. Nothing the client sends can add, fade or remove it.
- **Watermarks are part of what a render depends on.** The cache key includes them, so an account
  that upgrades never downloads a marked file from cache, and one that downgrades never downloads
  a clean one.
- **The candidate's own watermark.** The editor's style panel gains a watermark: on or off, its
  text (one line, up to 60 characters), position (diagonal, centre, tiled, top or bottom margin),
  colour and opacity. It is saved in the presentation, prints on every page of the PDF, and is
  available on every plan.
- **The preview shows what the file will carry.** The editor draws the brand mark over the pages
  of an account that would receive it, and the download menu says so and links to the plan that
  removes it.
- **Shared links follow the owner's plan.** A link shared by an account without `template_export`
  shows the brand mark, so printing the public page is not a way around it.

## Non-goals

- A watermark that cannot be removed. Anyone with a PDF editor can cover a picture; the server's
  control over which file it renders, for whom, is the enforcement. The mark is a deterrent and an
  advertisement.
- Choosing the brand mark's wording per account, or a custom brand mark for a paid plan.
- Marking the plain-text export or the library thumbnails.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `pdf-export`: an unentitled owner's export succeeds with the brand mark; watermarks join the
  cache key.
- `billing-plans`: `template_export` sells the clean file rather than the file.
- `template-editing`: the candidate's own watermark; the brand mark in the preview and the
  download menu.
- `resume-sharing`: a free owner's link shows the brand mark.

## Impact

- Depends on resumekit's watermark release (`WatermarkSchema`, `presentation.watermark`,
  `watermarks` on `TemplateDocument`, `PagedSheet`, `LetterDocument` and the export payloads),
  pinned in `pnpm-workspace.yaml` in the same PR.
- `libs/core`: `BRAND_WATERMARK` and `exportWatermarks(plan)`; `PublicResumeView.watermarks`.
- `apps/api`: the export routes (resume and letter) stop refusing an unentitled owner and send the
  marks; `exportCacheKey` and `letterExportCacheKey` include them; the public share read adds them
  from the owner's plan. The presentation route stores `watermark` as part of the presentation
  (validated by the schema it already parses). No new adapter; the Gotenberg `DocumentRenderer`
  is unchanged.
- `apps/web`: the style panel's watermark controls; `useDesignerState` saves `watermark` like the
  document's language; the editor and read-only views pass the brand mark for a free plan; the
  download menu and cover-letter download offer the marked PDF; the share page draws the link's
  marks; messages in English and Spanish.
- **Cost:** free accounts can now start renders. Export stays rate limited per account and makes no
  model call; the render cache serves repeats.
- No model call, no metering change.
- **PII and retention:** the candidate's watermark text is stored in the resume's presentation
  (the run document) and so is deleted with the resume and the account, and included in the
  personal-data export, by the paths that already handle the presentation. It may name an employer
  ("Confidential — prepared for Acme"), so it is treated like resume text: never in a trace, a span
  attribute or an error report. The brand mark is a constant and holds nothing personal.
