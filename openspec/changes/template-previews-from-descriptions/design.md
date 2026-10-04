# Design — template-previews-from-descriptions

## Decision: render the real templates statically

| Option                                     | Likeness                    | Weight (gz)                                   | Drift                    |
| ------------------------------------------ | --------------------------- | --------------------------------------------- | ------------------------ |
| Until now: hand markup + `.tp` CSS         | approximate, wrong 4/4 once | 9.5 KB HTML + 4.3 KB CSS on every page        | silent                   |
| Static render + pruned template CSS (this) | the template itself         | about 13 KB HTML + 10.9 KB CSS, gallery pages | none: tested DOM for DOM |
| Images                                     | exact, unreadable           | 404 KB+                                       | silent                   |
| Export bundle CSS                          | exact                       | 412 KB                                        | none                     |

## The static renderer: the real components, read-only

`src/static/render.tsx` server-renders `TEMPLATE_RENDERERS[id].Document` with
`renderToStaticMarkup`:

- inside the same `tpl-editor tpl-editor--static` root and presentation provider as the app's
  read-only view (`TemplateDocument`), minus `PagedSheet` — a static page is not paginated;
- read-only, every field is plain markup from props, so the server render is the browser render.

A first probe compared both for all 17 templates, byte for byte, before anything was built.
`static/parity.spec.tsx` keeps it so: 17 templates × full/empty/awkward × en/es. (The editor is
the case that fails — Craft.js fills node props in an effect a server render never runs — and
nothing here authors.)

**Build.** `vite.static.config.mts` bundles it for Node, with React inside and CSS imports
dropped, as `dist-static/static.mjs`. `scripts/build-static-css.ts` then:

1. renders every template with a full resume in each language;
2. keeps each rule of every library stylesheet only if every class it names and every attribute
   it tests occurs in some page (the positive parts of the selector only), and drops `@font-face`;
3. minifies the result to `dist-static/templates.css`.

The editor's chrome, rails and focus states fall away; 10.8 KB gzipped remains.

## Marketing

- **The seam.** `gallery/papers.ts` keeps one seam, `renderTemplatePaper(id, record, language)`,
  used by the gallery, the hero demo and the example pages. It maps the record onto a
  `ResumeObject` and renders it with `{ picture: true }`.
- **Picture mode** is the library's (`picture-context.tsx`):
  - `EditableText` draws a link as text and omits field paths and guidance;
  - the kit's `Heading` draws a `div[data-h]`, with zero-specificity heading defaults in
    `kit/heading.css`.
- **Loading.** The renderer is loaded on first use with `createRequire`, not imported: Nx loads the
  Vite config to compute the project graph before `build-static` has run.
- **The stylesheet.** `papers.css` imports `@cvgs/resume-templates/static.css` and is linked by the
  two home pages, the two example indexes and the two example shells; the build copies each
  shell's built links.
- **Size.** The paper is laid out at 8.5in and scaled by `zoom` to its frame, in steps below 25rem.
- **Leaks.** `render.spec.ts` renders every place papers appear in jsdom and tries every `site.css`
  selector against them. A rule that matches inside a paper fails, unless it is one of two
  deliberate exceptions (reduced motion, and the demo's highlight); a guarded rule carries
  `:not(:where(.tp *))`.
- **Pruning coverage.** `static/coverage.spec.tsx` asserts that every class a template's source
  names is drawn by some fixture page, so the pruner cannot drop a template's rules unseen.

## Boundary

`scope:marketing` may depend on `scope:templates`, and `apps/marketing/eslint.config.mjs` restricts
the imports to `@cvgs/resume-templates/static`. The site ships no React and no new script: the
renderer runs in the build.

## Risks

- **Fonts fall back.** Each paper names its template's own font stack, and the system face it
  lists is drawn. Loading the real faces (≈25 KB each) is out of scope.
- **Panel headings are catalog keys** (`doc.t.panels`, `doc.t.labels`). The literal English
  "Personal Information", "Locations", "Websites…", "Contacts" and "Title:" in Cobalt, Executive,
  Meridian and Contemporary are now translated.
