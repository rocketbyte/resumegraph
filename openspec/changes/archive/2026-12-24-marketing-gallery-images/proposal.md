# marketing-gallery-images

## Why

The landing page's template gallery drew each template live, shrunk to about 37% of a page. At
that size the text was grey lines, most papers ended part way down a frame that has a full page's
aspect, and the templates' own faces were not loaded, so a system fallback stood in for them.
Meanwhile `template-preview-images` (#154) built a generator that renders every template with a
sample resume, trims it to fill exactly one US Letter page, and photographs it in the template's
real faces: the pictures the app's template picker shows.

## What Changes

- The gallery shows each template as that photograph: `/media/templates/<id>-<lang>-v<n>.webp`,
  640 pixels wide (sharp on a high-density screen), lazy, with its size reserved and empty `alt`
  (the card's name and link already say what it is).
- `tools/template-previews/render.mts --site` writes them. English uses the picker's sample, so the
  landing page shows the picture the app does; Spanish uses the same seven people written in
  Spanish (`samples.es.mts`), rendered with Spanish headings, so each page fills the sheet.
- File names carry one version for the set (`shots.ts`), because `/media/**` is served immutable.
- The gallery's order changes so two neighbours never show the same sample person.
- The example pages (`/resume-examples/<job>`) keep the live render: there the paper is enlarged and
  its text is the content.

## Capabilities

### Modified Capabilities

- `marketing-site`: gallery panels are photographs of the template; example pages stay markup.

## Impact

- `apps/marketing`: `render.ts` (gallery panel), `shots.ts`, `site.css`, `gallery/previews.*.ts`
  (order only), `render.spec.ts`, `public/media/templates/` (34 images, at most 64 KB each, about
  1.5 MB in all; a visitor fetches only the panels in view).
- `tools/template-previews`: `render.mts --site`, `samples.es.mts`.
- `docs/marketing-template-previews.md`.
- **No API, data, model or PII change.** Every person pictured is invented.
