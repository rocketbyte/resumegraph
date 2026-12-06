# Marketing template previews

The template gallery on the marketing home page: a curated set of the catalog's templates, one
panel each, each a filled resume linking into the app on that template. The app's chooser offers
every template; the gallery is a shop window with a weight budget, under a heading that promises
every template shown is easy for hiring software to read. The same paper appears in the hero
demo's last scene (Executive) and on every resume example page (`/resume-examples/<job>`,
`/es/ejemplos-de-curriculum/<puesto>`), enlarged there with `zoom`.

## The gallery shows photographs; the example pages show the template (#157)

Since `marketing-gallery-images` the **home page's gallery** shows each template as a photograph
of its page, not a live render. At panel size a live render was grey lines on a half-empty sheet in
fallback fonts; the photograph is a full page in the template's real faces.

- **Where they come from.** `pnpm exec tsx tools/template-previews/render.mts --site` renders each
  gallery template with `@resumekit/react/static`, trims the sample until it fills one US Letter
  page, and photographs it 640 px wide. English uses the template picker's sample
  (`samples.mts`), so the landing page shows the picture the app does; Spanish uses the same
  people written in Spanish (`samples.es.mts`), rendered with Spanish headings.
- **Where they go.** `apps/marketing/public` + `templateImagePath(id, lang)` (`src/shots.ts`):
  `/media/templates/<id>-<lang>-v<n>.webp`. `/media/**` is immutable, so **bump
  `TEMPLATE_IMAGES_VERSION` before regenerating**, then delete the previous version's files.
- **When to regenerate.** After upgrading `@resumekit/react`, and when a template joins the gallery.
- **Budget.** Each image is at most 64 KB (asserted); they load lazily with their size reserved.
- **Order.** The samples share seven people across the templates, so the records are ordered so two
  neighbours never show the same person.

Everything below still describes the **example pages** (`/resume-examples/<job>`), the hero's
papers, and how a record is written: there the paper is enlarged and its text is the content, so it
stays the template itself.

## The one thing to understand first

**A panel is the template itself.** Since #113 the paper is the real template's read-only page,
rendered at build time and styled by the templates' own CSS. It is not a copy.

- **The renderer.** `@resumekit/react` ships `@resumekit/react/static` prebuilt (resumekit's
  `pnpm build`). It is a Node module, `renderStatic(template, resume,
language)`, that server-renders the real components in read-only mode and returns HTML.
  - Read-only, every field is plain markup from props, so the server render equals the browser
    render. resumekit's `packages/react/src/static/parity.spec.tsx` asserts it for every template, in
    both languages, over full, empty and awkward resumes.
  - The editor is different: Craft.js fills node props in an effect that a server render never
    runs, so an authoring render would be empty (`export/entry.spec.ts`). Nothing here authors.
- **The stylesheet.** The same build writes `@resumekit/react/static.css` (the shared
  kit, nodes and canvas) and `@resumekit/react/static/<id>.css` (one per template): every
  CSS file in the library, pruned to the rules a read-only page can match, and minified.
  - Marketing imports the shared sheet and the sheet of each template it shows through
    `src/papers.css`, linked only by the six page shapes that show a paper (the two home pages,
    the two example indexes, the two example shells).
  - It has its own gzip budget in `render.spec.ts`.
- **Picture mode.** `gallery/papers.ts` maps each invented record onto a `ResumeObject` and
  renders it with `{ picture: true }`.
  - The library then draws links as text and headings as `div[data-h]` (styled like headings at
    zero specificity, `kit/heading.css`), so seventeen invented `h1`s never enter the page
    outline.
  - It also omits editor attributes.
- **The boundary.** `scope:marketing` may import `@resumekit/react/static` and nothing else
  from the library (`apps/marketing/eslint.config.mjs`). The renderer runs at build time only;
  the site ships no React and no script for it. It is loaded on first use rather than imported,
  because Nx loads the Vite config to compute the graph before anything is built.

**There is no likeness drift any more.** Redesign a template — its description or its CSS — and
every panel follows on the next build, with no marketing change.

## Adding a template

A template added to the catalog is NOT added here automatically: the gallery shows the templates
it has records for. To show one, give it a record and link its sheet. A template whose `ats`
lines disclose it is not built for screening systems is never shown under this heading
(asserted).

1. **Write the record** in `gallery/previews.en.ts` and `previews.es.ts`, keyed by the catalog id.
   - **Every section must be filled:** summary, links, experience with bullets, education,
     grouped skills, certifications and a custom section. Floors are asserted: ≥3 roles,
     ≥1 education entry, ≥3 skill groups, ≥4 bullets, ≥1 certification, ≥1 custom section.
   - **A new career, invented, never a customer.** Check the existing records first; every
     template has its own person.
   - **Spanish is its own person**, not a translation. The keys must match; the people need not.
   - **Formats the mapping reads:**
     - `contact` is `email · phone · city`;
     - `org` is `Company · City`;
     - `dates` is `start — end`;
     - skill `items` are `·`-separated.
2. **Link its stylesheet**: `@import '@resumekit/react/static/<id>.css';` in
   `src/papers.css`. `render.spec.ts` holds the imports to the records.
3. **Photograph it for the gallery**: bump `TEMPLATE_IMAGES_VERSION` in `src/shots.ts`, give the
   template a sample in `tools/template-previews/samples.mts` and `samples.es.mts`, and run
   `pnpm exec tsx tools/template-previews/render.mts --site`. Remove the previous version's files.
4. **Build and look.** `pnpm nx run-many -t build test lint typecheck --projects=marketing`, then
   look at the rendered page.
   - A headless screenshot of `/resume-examples/` shows every paper at once.
   - For the gallery, extract the built section with the built stylesheets into one HTML file (the
     carousel animates, and browser screenshot tools time out on it).

## Hard constraints

These are not preferences. Each one fails a test or the CSP if broken.

- **One script per page.** `render.spec.ts` asserts exactly one `<script>` per page with
  byte-identical bodies, so a single CSP hash covers all of them. **No carousel library, no
  animation library.** The regex counts the tag inside HTML comments too: write "script element".
- **`style-src 'self'`.** No `style=` attributes, no inline `<style>`. A paper has none, because a
  resume with no presentation sets no inline style and every template declares its defaults on
  its root class.
- **Weight:**
  - the gallery markup is ≤ 14 KB gzipped per locale (17 real pages measured about 13 KB per locale);
  - the templates' stylesheet is ≤ 16 KB (15.4 KB since the template-fidelity pass), measured
    over what `papers.css` links: the shared sheet and the shown templates' sheets.

  A new panel means revisiting these on purpose.

- **Site rules must not reach into a paper.** A site rule like `.section h2` (0,1,1) beats a
  template's heading class (0,1,0).
  - `render.spec.ts` renders every place papers appear, tries every `site.css` rule against
    every paper element, and fails naming the rule.
  - Guard such a rule with `:not(:where(.tp *))`, which keeps its specificity.
- **Every panel names a catalog template, at most once**, and both locales show the same set.

## Standing rules

- **The records decide what is shown; the catalog decides what exists.** The gallery iterates its
  records, and an id the catalog does not know is a build failure. Example pages follow the
  records too.
- **The ATS badge is derived** from each template's `ats` guarantees; one with none shows none.
- **`Select Template` links `${APP_URL}?template=<id>`.**
- **Hover decorates; it never creates.** The action is in the markup for every panel, and the blur
  lives inside `@media (hover: hover) and (pointer: fine)`.
- **No structured data describing a preview candidate.** Asserted.
- **The full-width breakout and `overflow-x: clip` travel together**; `justify-content: safe
center`, never bare `center`.
- **The carousel is the page script's, and optional.** Changing the script changes its CSP hash in
  `firebase.json`; the test recomputes it.
- **Fonts fall back.** Papers name each template's own font stack; the faces themselves (~25 KB
  each) are not loaded, so the system fallback the stack names is drawn.

## What was tried and rejected

| Approach                                 | Verdict                                                                                         |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Hand-drawn marketing copies (until #113) | Drifted silently; the first pass got four of four panels wrong                                  |
| `renderToStaticMarkup` of the **editor** | Broken: renders empty resumes (Craft.js fills props in an effect). The read-only render is fine |
| `<img>` of each template (before #157)   | 404 KB as JPEG and unreadable then. Adopted for the gallery in #157: WebP, ≤ 64 KB, full page   |
| `dist-export/bundle.css`                 | about 1.3 MB gzipped: every supplied face is embedded in it as base64                           |
| The library's CSS unpruned               | Carries the editor's chrome; pruning to what a read-only page can match brings it to 15.4 KB    |
