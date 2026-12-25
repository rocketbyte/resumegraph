# template-previews-from-descriptions

## Why

The landing page gallery draws all 17 templates as marketing-owned copies: markup in
`gallery/papers.ts` and styles in `site.css` (`.tp--<id>`). The set of panels is tested against
the catalog; their likeness is not. A redesigned template's panel goes stale silently, and the
first hand pass got four of four panels wrong.

That design was chosen because the real templates could not be rendered statically, and because
their CSS was judged too heavy. Both premises have changed:

- **Templates are now data.** Every template is a `.template.yaml` description (#112). A
  framework-free renderer can turn a description and a resume into static HTML, with no React and
  no Craft.js.
- **New measurement.** The CSS of all 17 templates plus the kit, minified and gzipped together, is
  **10.7 KB**. The gallery's hand-written `.tp` CSS is **4.3 KB** gzipped, and today it is shipped
  in `site.css` to every page, including the many that have no gallery.

## What Changes

- **A static renderer** in `libs/resume-templates` (`@cvgs/resume-templates/static`, built by
  `resume-templates:build-static`). It server-renders the real components in read-only mode and
  returns HTML: the templates themselves, not a second implementation.
  - Read-only, every field is plain markup from props, so the server render equals the browser
    render. A parity test asserts that **DOM for DOM** for all 17 templates, in both languages,
    over full, empty and awkward resumes.
  - The editor's empty-render failure is specific to Craft.js in authoring mode, which never runs
    here.
- **Panels from descriptions.** The marketing build renders each panel with that renderer from
  each template's own description and the existing invented records (`previews.en/es.ts`), so a
  panel is the template.
  - `papers.ts` and the `.tp--<id>` styles are removed.
  - The paper keeps `aria-hidden`, and the frame, carousel and actions are unchanged.
- **The templates' own CSS** in a separate `papers.css`, linked only from pages that show a paper
  (home, the resume examples, the hero demo's last scene).
  - It is every library stylesheet pruned to the rules a read-only page can match (10.8 KB
    gzipped), with a gzip budget of its own (12 KB) in `render.spec.ts`.
  - `site.css` loses the `.tp` block.
- **Papers are pictures.** Marketing makes each paper inert:
  - links become text, and headings become `div[data-h]` drawn with the browser's heading
    defaults, so invented people's `h1`s never enter the page outline;
  - editor-only attributes are dropped.
  - Site rules that reached into papers (`h1`–`h3`, `p`, `*`, `svg`, `.section h2`) are guarded
    with `:not(:where(.tp *))`.
- **Fonts:** none are added. Each template's own font stack falls back to the system faces it
  already names; the panels are miniatures.
- **The boundary moves deliberately.** `scope:marketing` may import
  `@cvgs/resume-templates/static` and nothing else from the library, enforced by lint. The static
  entry imports no React and no Craft.js.

## Capabilities

### Modified Capabilities

- `marketing-site`: previews are the real templates' read-only markup and CSS, rendered at build
  time from their descriptions.

## Impact

- `libs/resume-templates`:
  - `src/static/` (renderer and parity test);
  - `vite.static.config.mts`, `scripts/build-static-css.ts`;
  - the package's `./static` and `./static.css` exports;
  - `postcss` and `esbuild` as its own dev dependencies.
- `apps/marketing`:
  - `gallery/` (`papers.ts` renders the real paper; the records kept);
  - `render.ts`, `examples.ts`, `site.css`, a new `papers.css`, `vite.config.mts`;
  - `render.spec.ts` (structural assertions become "the panel is the template's DOM");
  - `firebase.json`, only if the CSS link list changes headers.
- `eslint.config.mjs`: the marketing exception; `CLAUDE.md`'s architecture line;
  `docs/marketing-template-previews.md` and the `add-template-preview` skill rewritten.
- **Weight:**
  - pages without the gallery lose 4.3 KB of CSS;
  - pages with it gain about 6.5 KB of CSS (10.8 − 4.3), loaded as a separate cacheable file;
  - the gallery markup rises from 9.5 KB to about 13 KB per locale gzipped, and its budget
    moves from 12 KB to 14 KB on purpose.
- **PII:** none. The records are invented, as today. **Zero LLM spend.**
