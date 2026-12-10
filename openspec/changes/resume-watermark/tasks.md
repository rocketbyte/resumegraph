# resume-watermark — Tasks

## 1. resumekit (rocketbyte/resumekit, feat/watermark)

- [x] 1.1 `WatermarkSchema`, `presentation.watermark`, `watermarks` on `TemplateDocument`,
      `PagedSheet`, `LetterDocument` and both export payloads; painted as pictures.
- [ ] 1.2 Release it and pin the version here.

## 2. Core and API

- [x] 2.1 `BRAND_WATERMARK` and `exportWatermarks(plan)` in `libs/core`.
- [x] 2.2 The resume and letter export routes send `exportWatermarks(plan)` and no longer refuse an
      unentitled owner.
- [x] 2.3 `exportCacheKey` and `letterExportCacheKey` include the marks.
- [x] 2.4 `PublicResumeView.watermarks`, from the owner's plan; a failed plan read draws the mark
      and is reported.

## 3. Web

- [x] 3.1 `useDesignerState`: `watermark` saved like `language`; the brand mark for a free plan.
- [x] 3.2 The style panel's watermark group; the editor and read-only views pass the marks.
- [x] 3.3 The download menu and the cover-letter download offer the watermarked PDF to a free
      account, with the plan that removes it; plain text stays behind the plan.
- [x] 3.4 The share page draws the link's marks. Messages in English and Spanish.

## 4. Check

- [ ] 4.1 The repo check; in the running app, a free and a paid account each export a resume and a
      letter, and a free account's shared link shows the mark.
