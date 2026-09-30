---
name: add-template-preview
description: Add a résumé template to the marketing landing page's template gallery, or fix an existing panel. Use whenever the request is to show a template on the landing page, add a template card/preview/panel, update the template carousel, or make a panel match the real template. Covers apps/marketing/src/gallery (previews and papers), the .tp--<id> styles and the gallery carousel.
---

# Add a template preview to the landing page

**Read `docs/marketing-template-previews.md` before writing anything.** It holds
the full process, the rejected alternatives with their numbers, and the traps.
This file is the short form: what to do, in order, and what must not be got
wrong.

## Step 0 — get a rendering of the real template. Non-negotiable.

Render the real template yourself through the export bundle in headless
Chromium — the guide's step 1 has the recipe. Ask for a PDF only if that fails.

Do not infer the design from `libs/resume-templates/**/*.css`. That was tried
and produced four confident, wrong panels: Harvard is sans-serif, Executive's
monogram carries one initial, Meridian has a navy contact strip the CSS does not
reveal, and Cobalt's narrow column is on the left. **Class names say what a rule
targets, not what the page looks like.**

## The four things that must not be got wrong

1. **No library, ever.** `render.spec.ts` asserts exactly one `<script>` per
   page, byte-identical, so one CSP hash covers them. A carousel or animation
   library fails that test and the CSP. The regex counts the tag **inside HTML
   comments too** — write "script element" in prose.
2. **These are not the real renderers.** `renderToStaticMarkup` of the real
   components silently renders empty résumés (see
   `libs/resume-templates/src/export/entry.spec.ts`), and `apps/marketing` may
   not depend on `scope:templates`. Write marketing-owned markup.
3. **Both locales, every section.** English and Spanish records, each filled
   with summary, links, experience with bullets, education, grouped skills,
   certifications and a custom section. Floors are asserted.
4. **≤ 12 KB gzipped** for the whole gallery per locale, asserted (17 panels
   measured 9.5 KB). Every catalog template must have exactly one panel.

## Order of work

1. PDF → read header shape, column structure, heading style, entry shape, exact
   colours.
2. `gallery/previews.en.ts` + `gallery/previews.es.ts` — the record, keyed by catalog id. A **new
   career**, invented, never framed as a customer. Spanish is its own person.
3. `gallery/papers.ts` → a layout in `LAYOUTS`. Follow that template's own
   structure; never reuse another's shape with different colours.
4. `site.css` → `.tp--<id>`. Type on a dark ground **must set its own
   foreground** or it inherits the ink meant for white paper.
5. `render.spec.ts` → a structural assertion for the new layout. Most existing
   tests generalise over the catalog already.
6. `pnpm nx run-many -t build test lint typecheck --projects=marketing` and
   `pnpm nx format:check`. Read the real output, not a grep that happens to
   match the word `Tests`.
7. **Look at it rendered.** Extract the built section plus the built stylesheet
   into one HTML file and open it. Several defects here were only ever visible
   that way.

## Do not offer

Images (404 KB against 4.7 KB of HTML, unreadable at panel size), importing the
real template CSS (11.4 KB render-blocking, crosses the boundary), or
`dist-export/bundle.css` (412 KB gzipped — it has a font embedded in it). All
three were evaluated and rejected; the numbers are in the guide.
