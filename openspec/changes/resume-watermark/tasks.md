# resume-watermark — Tasks

## 1. resumekit (rocketbyte/resumekit, feat/watermark)

- [x] 1.1 `WatermarkSchema`, `presentation.watermark`, `watermarks` on `TemplateDocument`,
      `PagedSheet`, `LetterDocument` and both export payloads; painted as pictures.
- [x] 1.2 Release it (0.8.0) and pin the version here.

## 2. Core and API

- [x] 2.1 `BRAND_WATERMARK` ("Resume Graph", tiled, brand azure) and
      `exportWatermarks(plan, fundedBy)` in `libs/core`.
- [x] 2.1a `funded_by` on the run, recorded by the tailor routes (create and retry), on the run
      view and copied onto a share.
- [x] 2.2 The resume and letter export routes send `exportWatermarks(plan, run.funded_by)` (a letter
      following its run) and no longer refuse an unentitled owner.
- [x] 2.3 `exportCacheKey` and `letterExportCacheKey` include the marks.
- [x] 2.4 `PublicResumeView.watermarks`, from the owner's plan and the share's funding; a failed
      plan read draws the mark and is reported.

## 3. Web

- [x] 3.1 `useDesignerState`: `watermark` saved like `language`; the brand mark the file will carry.
- [x] 3.2 The style panel's watermark group; the editor and read-only views pass the marks.
- [x] 3.3 The download menu names a marked PDF as such, with the plan that removes it, and offers
      plain text on every plan.
- [x] 3.4 The share page draws the link's marks. Messages in English and Spanish.

## 4. Check

- [ ] 4.1 The repo check; in the running app, a free and a paid account each export a resume and a
      letter, and a free account's shared link shows the mark.
