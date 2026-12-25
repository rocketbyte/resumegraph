## 1. Build

- [x] 1.1 `apps/web`: hide the sheet's on-screen watermark layer in `TemplateEditor`, leaving the print layer, and correct the comments that say the editor shows the marks
- [x] 1.2 `apps/web`: say in `WatermarkControls` where the candidate's mark appears, in English and Spanish

## 2. Verify

- [x] 2.1 `apps/web`: `lint`, `typecheck` and the existing tests pass, and `nx format:check` passes; no new tests, as this is a visual change
- [x] 2.2 In a browser, on a resume with both marks: the editor's page is clean on screen and marked in print, and the preview shows both marks
