# template-preview-images

## Why

The wizard's template picker (#152) shows each template as a hand-drawn miniature: grey bars that
hint at a layout. The owner wants the picker to show what each template really looks like — a
high-quality picture of a filled, one-page resume at the template's own page size, with text at its
natural size rather than enlarged.

## What Changes

- **A preview image per template**: the template rendered by `@resumekit/react/static` with a sample
  resume suited to it, trimmed until it fills one US Letter page, photographed in Chrome at reduced
  scale and saved as a 480 × 621 WebP beside the template's thumbnail
  (`apps/web/src/features/template/templates/<id>/preview.webp`).
- **A generator** (`tools/template-previews/`, `render.mts` and `samples.mts`) to re-create them
  after a `@resumekit/react` upgrade. Seven invented sample people across fields.
- **The picker** shows the pictures, three to a row, loaded only when it opens; a template without a
  picture falls back to its miniature.

## Capabilities

### Modified Capabilities

- `tailoring-ux`: the wizard's template picker shows real previews.

## Impact

- `apps/web/src/features/template/previews.ts`, `templates/*/preview.webp` (27 images, about
  0.85 MB in all, loaded lazily), `apps/web/src/features/tailor-wizard/TemplateStep.tsx`,
  `tools/template-previews/*`.
- No API, data or model change. The samples are invented people; no candidate data is used.
