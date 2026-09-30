# Design — marketing-template-carousel

## Source of truth for each panel

Each template was rendered with a complete sample resume through the export bundle — the same
components, stylesheets and paginator as the app and the PDF — and each panel follows that
rendering's structure: header shape, which side the rail sits on, band or sidebar, monogram,
logos, skill chips, accent colour. `renderToStaticMarkup` of the real components is still not
used (it renders empty resumes), and `scope:marketing` still does not depend on
`scope:templates`: the renderings are references, the panels are marketing-owned markup.

## Structure

- `gallery/previews.en.ts`, `gallery/previews.es.ts` — the candidates, keyed by template id.
- `gallery/papers.ts` — `renderTemplatePaper(id, preview, headings)`: shared section builders
  (profile, experience, education, skills as list/run/chips, certifications, custom) and one
  layout function per template id. A table, not a switch: an id without a layout is a build error.
- `render.ts` keeps `renderTemplateGallery` and re-exports `renderTemplatePaper`.

## The carousel

The page's one script, extended (byte-identical on every page; CSP hash updated):

1. Finds `.tpls`; does nothing without it, or with reduced motion.
2. Appends a clone of every panel: `aria-hidden="true"`, links `tabindex="-1"` — clickable by
   pointer (a visible card must be selectable), invisible to assistive technology and Tab.
3. Advances `scrollLeft` on each animation frame (~32 px/s); `scrollLeft` wraps by the width of
   one set, so the loop is seamless in both directions.
4. Stops while the pointer is over the row, focus is inside it, the tab is hidden, or the row is
   off screen; pauses 1.5 s after any manual wheel, touch or drag so it never fights the visitor.
5. Adds prev/next buttons (one card per press) for fast browsing.

CSS: `.tpls.is-looping` turns off scroll-snap and smooth scrolling (they fight per-frame steps).

## Budget

12 KB gzipped per locale for the gallery markup (measured 9.5 KB), asserted. Clones cost nothing on the wire.

## Rejected

- **A CSS marquee** — needs the panels duplicated in the HTML (~15 KB more) and cannot be scrolled
  by hand, which is the point of "scroll faster manually".
- **A carousel library** — the one-script rule and the CSP.
- **Images of the templates** — rejected in `docs/marketing-template-previews.md` on weight.
