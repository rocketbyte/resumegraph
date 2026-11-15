---
name: add-template-preview
description: Add a resume template to the marketing landing page's template gallery, or fix a panel. Use whenever the request is to show a template on the landing page, add a template card/preview/panel, update the template carousel, or make a panel match the real template. Covers apps/marketing/src/gallery (records and the static paper), papers.css and the gallery carousel.
---

# Add a template preview to the landing page

**Read `docs/marketing-template-previews.md` first.** This is the short form.

## The model

A panel **is** the template: its read-only page, server-rendered at build time by
`@resumekit/react/static` and styled by the templates' own pruned CSS. There is no
per-template marketing markup or CSS to write. A template that looks wrong in a panel looks wrong
in the app: fix the template (its `.template.yaml` or `.css`, in resumekit — `pnpm dev:link`
to see the fix here before it is released), not the panel.

**The home page's gallery is the exception (#157):** its panels are photographs of each template's
page, made by `pnpm exec tsx tools/template-previews/render.mts --site` (English from the picker's
`samples.mts`, Spanish from `samples.es.mts`) under `templateImagePath` in `src/shots.ts`. Bump
`TEMPLATE_IMAGES_VERSION` before regenerating (`/media` is immutable), regenerate after a resumekit
upgrade, and keep each image ≤ 64 KB. Example pages and the hero still render the template live.

## Adding a template

1. Add its record to `gallery/previews.en.ts` and `gallery/previews.es.ts`, keyed by catalog id.
   - **A new career, invented, never a customer.** Spanish is its own person.
   - **Every section filled**, with the floors in the guide.
   - **Formats the mapping reads:**
     - `contact` is `email · phone · city`;
     - `org` is `Company · City`;
     - `dates` is `start — end`;
     - skill `items` are `·`-separated.
   - **Link its stylesheet** in `src/papers.css`: `@import '@resumekit/react/static/<id>.css';`.
   - **Never show a template whose `ats` lines say it is not built for screening systems.**
2. Give it a sample in `tools/template-previews/samples.mts` and `samples.es.mts`, bump
   `TEMPLATE_IMAGES_VERSION`, and run `render.mts --site` for the gallery's photographs.
3. `pnpm nx run-many -t build test lint typecheck --projects=marketing` and
   `pnpm nx format:check`. Read the real output.
4. **Look at it rendered:**
   - a headless screenshot of `/resume-examples/` shows every paper;
   - for the gallery, extract the built section with the built stylesheets into one page.

## What must not be got wrong

1. **No library, ever.** One byte-identical script element per page (CSP hash).
2. **Marketing imports only `@resumekit/react/static`.** Lint enforces it. Never import the
   React entry into the site.
3. **Papers are pictures:** `renderStatic(..., { picture: true })`, which draws inert links,
   headings as `div[data-h]`, and no editor attributes.
4. **Site rules must not leak into papers.** `render.spec.ts` fails naming a leaking rule. Guard
   it with `:not(:where(.tp *))`.
5. **Budgets:** gallery markup ≤ 14 KB gzipped per locale; the linked templates' stylesheets ≤ 16 KB.
