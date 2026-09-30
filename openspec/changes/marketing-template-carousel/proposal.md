# marketing-template-carousel

## Why

The catalog offers 17 templates; the landing page shows 4. A visitor choosing a product for its
output sees less than a quarter of it, and the other 13 are only discoverable after signing up.

## What Changes

- **Every template gets a panel**, 13 new ones, each written from a rendering of the REAL template
  through the export bundle (`libs/resume-templates/dist-export`) in headless Chromium — the
  guide's step 0, produced locally rather than from stylesheets.
- **Each panel has its own invented candidate**, a different career per template, in English and
  a separate Spanish person, filling every section the template draws.
- **The gallery becomes an endless carousel**, progressively enhanced by the page's one script:
  it clones the panels (clones `aria-hidden`, their links out of the tab order), scrolls slowly,
  stops under the pointer or keyboard focus, pauses while the visitor scrolls it by hand, and wraps
  seamlessly. Prev/next buttons for fast browsing are created by the script, so no control exists
  that needs it. Without the script, or with reduced motion, it is today's scrollable row. The
  hover blur and Select Template stay as they are.
- **The set is total**: a test asserts one panel per catalog template, both ways.
- **Clean structure**: previews move to `src/gallery/previews.{en,es}.ts` and the papers to
  `src/gallery/papers.ts` — one layout per template, composed from shared section builders.
- **The gallery's weight budget rises from 6 KB to 12 KB gzipped per locale**, deliberately: 17
  panels at ~0.9 KB. The loop's clones are made in the browser and add no bytes. Panels off
  screen skip rendering (`content-visibility: auto`).
- **Found while auditing the templates**: Executive inked achievement titles, course titles and
  language meters in its rule grey (`--e-accent`, ~1.6:1 on white). Fixed in
  `libs/resume-templates` through the template-author process, and recorded under
  `resume-supporting-sections` (#85), the open change that introduced those sections: the
  defaults are now navy ink and a pale rule, and a chosen accent still colours both.

## Capabilities

### Modified Capabilities

- `marketing-site`: the gallery shows every template, as a carousel.

## Impact

- `apps/marketing`: `src/gallery/*` (new), `render.ts`, `content.ts`, `content.es.ts`,
  `locale.ts`, `site.css`, `render.spec.ts`; the page script in every page and its CSP hash in
  `firebase.json`.
- `libs/resume-templates`: `executive.css` (+ its spec).
- Depends on `marketing-career-profile-story` (#104). No adapter, port or endpoint. **Zero LLM
  spend. No PII**: every candidate is invented.
