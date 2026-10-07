# ten-new-templates

## Why

The catalog holds seventeen templates, drawn from résumé-builder references. The designs most
candidates actually reach for — the ones that circulate on GitHub and in the Overleaf gallery and
are recommended in engineering, research and academic communities — are LaTeX designs, and none of
them is offered. A candidate who has used one for years, or whose field expects one, has to give it
up to use the product.

Ten of the most used ones cover careers the catalog serves thinly and give an honest mix of
screening-safe and expressive layouts:

| Template | Reproduces              | Career it serves                         | Columns | Screening     |
| -------- | ----------------------- | ---------------------------------------- | ------- | ------------- |
| Crimson  | Awesome CV              | software, research, technical leadership | 1       | safe          |
| Engineer | Jake's Resume           | software, new graduates, internships     | 1       | safe          |
| Split    | Deedy Resume            | experienced engineers                    | 2       | reading order |
| Academic | moderncv (classic)      | academia, European applications          | 1       | safe          |
| Alta     | AltaCV                  | consulting, business                     | 2       | reading order |
| Prism    | Friggeri CV             | data and product                         | 2       | **not** safe  |
| Hipster  | Simple Hipster CV       | marketing, creative                      | 2       | **not** safe  |
| Scholar  | Elegant Resume Template | law, humanities, finance                 | 1       | safe          |
| Portrait | Twenty Seconds CV       | design, media                            | 2       | **not** safe  |
| Curve    | Curve CV                | researchers with publications            | 1       | safe          |

Every one is published under a licence that allows a reimplementation (MIT, Apache-2.0, LPPL, or
the Overleaf gallery's terms); the templates are written fresh in HTML and CSS from a rendering of
each sample, copying no source, font or artwork. Authors, licences and sources are recorded in
`docs/template-references/README.md`. No user-facing name or description names an author or the
original project.

## What Changes

- **Phase A (this change's first section):** the ten are registered everywhere a template is —
  core catalog (honest `ats` lines; the three expressive designs disclose plainly that they are
  not built for screening systems), renderer registry, stylesheet imports, web translations
  (English and Spanish), chooser miniatures, reference images — each with a minimal description
  and stylesheet that renders every section and passes the conformance suite.
- **Phase B (one section per template):** each template's description and stylesheet are
  rewritten to reproduce its reference, by one author per template working only inside its own
  folder.
- **Template faces (phase A2):** the typefaces several designs are drawn in ship with the
  library as faces a template sets, not catalog entries a candidate picks — Latin Modern Roman
  (+ Caps, Mono), Source Sans 3, Roboto, Raleway, Lato's thin weights, Roboto Slab, Clear Sans,
  Cabin, Crimson Pro and Inconsolata (design, decision 11). Each is fetched only when a template
  sets it, embedded in an exported PDF only when used, and never shipped to the marketing site.
- The static stylesheet the marketing site links is split into a shared sheet and one sheet per
  template, so the site pays only for the templates it shows. The marketing gallery stays a
  curated set: none of the ten is added to it, and a design that discloses it is not built for
  screening may never appear under its "easy for hiring software to read" heading (asserted).

## Capabilities

### Modified Capabilities

- `template-rendering`: ten templates join the catalog; a template's guarantees may disclose that
  it is not built for screening systems.

## Non-goals

- **A4.** Five references are A4. The paginator, the paged canvas and the PDF export are Letter
  only (`PAGE_HEIGHT`, `@page`), so every template is declared and rendered on Letter, and the A4
  designs are reproduced in proportion. A4 support is its own change.
- **New catalog typefaces.** The faces the designs need ship as template faces (see What
  Changes); none joins `DOCUMENT_FONTS` or the typeface picker.
- **Skill rating bars, charts, logos and photographs.** The references draw them; the résumé holds
  no value behind them (`docs/template-contract.md`). Portraits are initials, logos are not drawn,
  bars and charts are not drawn.
- **The marketing gallery.** None of the ten gets a panel in this change.
- **New résumé fields.** Publications, talks and grants are custom sections; no schema change.

## Impact

- `libs/core`: `src/lib/template.ts` (ten catalog entries).
- `libs/resume-templates`: ten folders under `src/templates/`, `src/registry.ts`,
  `src/document.css`, `scripts/build-static-css.ts` and `package.json` (per-template static
  sheets, `./static/*.css`).
- `libs/resume-templates/src/fonts/`: 33 template-face WOFF2 files, their `@font-face` rules in
  `fonts.css`, licences in `licenses/`, `README.md`, and `fonts.spec.ts` (a template-faces list
  beside the catalog check). The export bundle grows with them (design, decision 11).
- `apps/web`: `messages/en.json`, `messages/es.json`, `src/i18n/core-text.ts`,
  `src/features/template/thumbnails.ts`, `thumbnails.css`, ten `templates/<id>/<Id>Thumb.tsx`;
  `EditResume.spec.tsx` (a query scoped to the field it meant, now that a template is called
  "Engineer").
- `apps/marketing`: `src/papers.css` links the shared sheet and the shown templates' sheets;
  `render.spec.ts` follows the records rather than the catalog.
- `docs/`: `template-references/` (ten images, origins and licences),
  `marketing-template-previews.md`, `template-contract.md`, `pdf-export.md` (the inlined-font
  count).
- **PII:** none; rendering only. **Zero LLM spend.**
