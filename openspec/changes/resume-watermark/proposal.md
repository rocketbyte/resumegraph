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

- **A resume nobody paid for downloads watermarked.** Its PDF, and its cover letter's, carry the
  brand mark — "Resume Graph", tiled and tilted over every page in the brand azure — unless it was
  paid for:
  - **by the account:** the plan grants `template_export` (Pro);
  - **by the resume:** it was tailored on a paid plan's monthly allowance or on a purchased credit.
    It stays clean after a downgrade.

  A resume tailored with the free plan's two one-time grants, or started blank, on a free account
  carries the mark. Plain text, which the free plan promises, downloads on every plan.

- **Each resume records what paid for it.** A tailored run keeps the bucket its reservation drew
  from (`funded_by`: `grant`, `allowance` or `credit`); a retry that draws again records the new
  one. Runs from before this change, and blank documents, follow the account's plan.
- **The server decides the mark, every time.** The export route builds the payload's `watermarks`
  from the account's plan at render time and the run's stored funding. The mark's text, position, colour and opacity are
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
- **Shared links follow the same rule.** A link to a resume whose file would be marked shows the
  brand mark, so printing the public page is not a way around it.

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

- `pdf-export`: every owner's export succeeds; a resume nobody paid for carries the brand mark;
  watermarks join the cache key.
- `billing-plans`: `template_export` (or a paid tailoring) sells the clean file rather than the
  file; plain text is not gated.
- `template-editing`: the candidate's own watermark; the brand mark in the preview and the
  download menu.
- `resume-sharing`: a link shows the brand mark its resume's file would carry.

## Impact

- Depends on resumekit's watermark release (`WatermarkSchema`, `presentation.watermark`,
  `watermarks` on `TemplateDocument`, `PagedSheet`, `LetterDocument` and the export payloads),
  pinned in `pnpm-workspace.yaml` in the same PR.
- `libs/core`: `BRAND_WATERMARK` and `exportWatermarks(plan, fundedBy)`;
  `RunRecord.funded_by` (with `CreateRunInput`), `RunView.funded_by`, `SharedResume.funded_by`;
  `PublicResumeView.watermarks`.
- `apps/api`: the tailor routes record the reservation's source on the run (create and retry); the
  export routes (resume and letter, the letter following its run) stop refusing an unentitled
  owner and send the marks; `exportCacheKey` and `letterExportCacheKey` include them; sharing copies
  the run's funding onto the share and the public read adds the marks. The Firestore `RunStore`
  adapter (owned by `firestore-persistence`) and the in-memory stores persist `funded_by` on
  create; nothing else in them changes. The presentation route stores `watermark` as part of the presentation
  (validated by the schema it already parses). No new adapter; the Gotenberg `DocumentRenderer`
  is unchanged.
- `apps/web`: the style panel's watermark controls; `useDesignerState` saves `watermark` like the
  document's language; the editor and read-only views pass the brand mark the file will carry;
  the download menu names the PDF as watermarked with the plan that removes it, and offers plain
  text on every plan; the share page draws the link's marks; messages in English and Spanish.
- **Cost:** free accounts can now start renders. Export stays rate limited per account and makes no
  model call; the render cache serves repeats.
- No model call, no metering change.
- **PII and retention:** the candidate's watermark text is stored in the resume's presentation
  (the run document) and so is deleted with the resume and the account, and included in the
  personal-data export, by the paths that already handle the presentation. It may name an employer
  ("Confidential — prepared for Acme"), so it is treated like resume text: never in a trace, a span
  attribute or an error report. The brand mark is a constant and holds nothing personal;
  `funded_by` is an id-free scalar, deleted with the run.
