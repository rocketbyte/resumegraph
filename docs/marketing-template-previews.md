# Marketing template previews

The template gallery on the marketing home page: one panel per template in
`TEMPLATES`, each a filled résumé, each linking into the app on that template.

This is the guide for adding the **next** one. It records the constraints that
decide the technique, the process that produced the four that exist, and the
mistakes that were made getting there — because three of them were invisible
until something specific caught them.

---

## The one thing to understand first

These previews are **marketing's own markup**. They are not the real templates,
and that is a decision, not a shortcut.

Two independent reasons, both load-bearing:

1. **The real renderers cannot be server-rendered.** `libs/resume-templates` is
   React plus Craft.js. `libs/resume-templates/src/export/entry.spec.ts` records
   what happens if you reach for the obvious approach:

   > `renderToStaticMarkup` … "produces a document of exactly the right shape
   > with every field `undefined`, because Craft.js populates node props in an
   > effect and the server renderer runs none. It does not throw. It renders an
   > empty résumé."

   A marketing build that did this would emit correctly-shaped blank pages and
   pass every test.

2. **The Nx boundary forbids the dependency.** `eslint.config.mjs` allows
   `scope:marketing` to depend on `scope:core`, `scope:design` and
   `scope:billing` — not `scope:templates`. That boundary exists so a static
   site never acquires a React and Craft.js dependency.

**The cost is drift, and it is accepted openly.** The _set_ of previews cannot
drift — `render.spec.ts` asserts it against the catalog in both directions. The
_likeness_ can. **Redesign a template and its panel is silently stale.** Nothing
fails. That is the standing risk of this design and the reason step 1 below
exists.

### What was tried and rejected

| Approach                                           | Verdict                                                                                                                                                     |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `renderToStaticMarkup` of the real components      | **Broken** — silently renders empty résumés                                                                                                                 |
| jsdom prerender of the export bundle at build time | **Works** (verified: all four reach `state=ready` with real DOM) but needs the `scope:templates` boundary change, and emits ~3 KB of DOM per template       |
| `<img>` of each template                           | **Rejected** — 404 KB as JPEG, 808 KB as PNG, versus 4.7 KB of HTML. Unreadable at panel size either way, invisible to screen readers, and stale in silence |
| Importing the real per-template CSS                | **Rejected** — 11.4 KB gzipped of render-blocking CSS, and still needs the boundary change                                                                  |
| `dist-export/bundle.css`                           | **Unusable** — 569 KB raw / 412 KB gzipped, because 534 KB of it is a base64 font embedded for PDF fidelity                                                 |

---

## Where a panel appears

The same paper is drawn in three places, so a change to a layout shows up in all
of them: the home page gallery (and its carousel), the hero demo's last scene
(Executive), and the template's **resume example page** —
`/resume-examples/<job>` and `/es/ejemplos-de-curriculum/<puesto>`, generated at
build from `shells/example.*.html` (#106). On an example page the paper is
enlarged with `zoom` and is the page's main content, so check it there too.

## Hard constraints

These are not preferences. Each one fails a test or the CSP if broken.

- **One script per page.** `render.spec.ts` asserts exactly one `<script>` per
  page with byte-identical bodies, so a single CSP hash covers all of them. **No
  carousel library, no animation library, no exceptions.**
  - The regex counts `<script` **inside HTML comments too**. A comment
    explaining why there is no carousel library, written with the literal tag in
    it, failed the build. Spell it "script element" in prose.
- **`style-src 'self'`** — no `style=` attributes, no inline `<style>`.
- **`img-src 'self' data:`** — images would load, but the site ships none, and
  the gallery must not start.
- **Weight budget: ≤ 12 KB gzipped** for the whole gallery, per locale, asserted
  in `render.spec.ts`. All 17 templates measured 9.5 KB (#105), so a new
  template means revisiting the number on purpose, not squeezing it in.
- **Every catalog template has exactly one panel**, asserted both ways. A
  template added to `libs/core` fails the build until it has a panel here.
- **Both locales.** Every preview needs an English and a Spanish record.

---

## Process for adding a template

### 1. Get a rendering of the real template — first, always

**Do not work from the stylesheet.** Render the real template instead — you do
not need the app running:

1. `pnpm nx run resume-templates:build-export` and `pnpm nx build core`.
2. Build the same HTML shell `apps/api/src/export/document.ts` builds:
   `dist-export/bundle.css` in a `<style>`, a `<div id="cvgs-export-root">`,
   `window.__CVGS_EXPORT__ = { resume, presentation }`, then `bundle.js`.
3. Parse the sample resume and presentation through `ResumeObjectSchema` and
   `ResumePresentationSchema` from `libs/core/dist` first — the app fills
   defaults the bundle relies on, and a raw object renders `failed`.
4. Open it in headless Chromium (Playwright), wait for
   `window.__CVGS_EXPORT_STATE__ === 'ready'`, and screenshot or print it.

That is the same bundle, stylesheet and paginator the app and the PDF export
use. #105 rendered all 17 this way — and caught a real contrast bug in
Executive while doing it.

An earlier pass inferred all four designs from CSS
selectors and produced four confident, wrong panels:

- Harvard is **sans-serif**. Its "classic résumé" description reads as serif.
- Executive's monogram carries **one** initial, not two.
- Meridian has a **navy contact strip** under the charcoal crown — invisible in
  the CSS, obvious in the PDF.
- Cobalt puts the **narrow column on the left**, not the right.

Class names say what a rule targets. They do not say what the page looks like.

### 2. Read the structure and palette off the rendering

Record, before writing anything:

- **Header shape** — centred block, coloured band, crown, crest? What is in it,
  in what order, and what is the contact line doing?
- **Column structure** — one column, main + aside, narrow + wide? Which side is
  the narrow one?
- **Section headings** — case, letter-spacing, serif or sans, ruled or not, rule
  width.
- **Entry shape** — what is bold: the company or the title? Which sits above?
  Where do the dates go?
- **Exact colours.** Sample them, or read the custom properties out of the
  template's own CSS (`--e-navy: #26314a`, `--m-accent: #a84026`,
  `--c-accent: #1f58bc`). Do not eyeball them.

### 3. Write the record

In `apps/marketing/src/gallery/previews.en.ts` and `previews.es.ts`, keyed by
the template's catalog id.

**Every section a template can draw must be filled.** The shape mirrors
`ResumeObject`: summary, links, experience with bullets and `tech`, education,
skills grouped, certifications, and a custom section. A preview that omits a
section is a preview of a template that does not exist — and the omitted ones
are usually the ones whose layout is most worth showing.

Asserted as a floor: **≥3 roles, ≥1 education entry, ≥3 skill groups, ≥4
bullets, ≥1 certification, ≥1 custom section.**

Rules for the content itself:

- **A new career.** Seventeen renderings of one person would show the
  templates and say nothing about whose resume they are for. Check the existing
  records before picking one; every template has its own.
- **Invented, always.** A site whose promise is that it will not fabricate a
  candidate's experience cannot advertise itself with a real résumé.
- **Never a customer.** No testimonial framing, no endorsement, no real company
  presented as a client. The section lede says so explicitly and a test asserts
  it.
- **Spanish is its own person**, not a translation. A candidate reads as a
  template the moment their name and employer come from another language. The
  _keys_ must match; the people need not.

### 4. Write the markup

A layout in `LAYOUTS` in `apps/marketing/src/gallery/papers.ts`. Sections are
built once (`buildParts`: entry shapes, skills as list/run/ruled/chips, logos);
a layout places them. Reuse a shared frame (`twoColumn`, `sidebar`, `columns`)
only where the real templates share that structure — **do not reuse another
template's shape with different colours.** That is exactly what produced Meridian as two cramped
columns of experience when the real template is a wide main column beside a
narrow aside.

The paper is `aria-hidden`. It is illustrative filler; reading four invented
résumés aloud is noise to someone choosing a layout. **The text stays in the DOM
for crawlers**, which is the point.

### 5. Write the styles

`site.css`, under the template gallery block, scoped to `.tp--<id>`. Name the
template's colours as `--tp-accent`/`--tp-ink`/`--tp-rail` on its class; the
shared frames read them.

- Existing design tokens for the page furniture; the template's **own** exact
  colours for the paper.
- Animate only `transform` and `opacity`.
- Anything that puts type on a dark ground **must set its own foreground**.
  Meridian's name was dark grey on a dark grey crown — invisible — because
  `.tp__name` sets an ink for the templates that sit on white paper.
- Watch for wrapping in the header. Cobalt's name wrapped under its crest at
  panel width until the header went from three grid columns to two.

### 6. Add the tests

`render.spec.ts`, in the `the template gallery` describe. The existing ones
generalise over `Object.keys(TEMPLATES)`, so most cover a new template for free.
Add a structural assertion for the new layout, in the shape of:

```ts
expect(html).toMatch(/tp--newid[\s\S]*?tp__band[\s\S]*?tp__monogram/);
```

That is what stops "one shape, four skins" coming back silently.

### 7. Verify

```
pnpm nx run-many -t build test lint typecheck --projects=marketing
pnpm nx format:check
```

**Read the actual output of each**, not a grep that happens to match the test
line. A run was reported green off a grep that matched `Tests` and missed
`error TS` — typecheck was failing on a helper left without callers.

Then **look at it rendered**. Extract the built section with the built stylesheet
into one HTML file and open it. Three of the defects in this component's history
were only visible that way.

---

## Standing rules

- **The catalog is the source of truth.** The gallery iterates
  `Object.keys(TEMPLATES)` from `libs/core`. A template added there without a
  preview fails the build; a preview for a removed template fails the build.
- **The ATS badge is derived.** A template earns it by declaring guarantees in
  `ats`; one with an empty array shows none. The `ats` lines are promises a
  candidate can trust in a screening system, and the page must not make that
  promise on the catalog's behalf.
- **`Select Template` links `${APP_URL}?template=<id>`** — the parameter
  `useDesignerState.ts` already reads and validates. Nothing on the app side
  needs to change.
- **Hover decorates; it never creates.** The action is in the markup for every
  panel unconditionally, and the blur lives inside
  `@media (hover: hover) and (pointer: fine)`. A hover-only control is
  unreachable for most traffic to a job-search site, and Google indexes
  mobile-first.
- **No structured data describing a preview candidate.** Telling a search engine
  that four invented people are real is a false claim. Asserted.
- **The full-width breakout and `overflow-x: clip` travel together.** `50vw`
  measures the viewport including the scrollbar gutter, so the breakout alone
  gives the whole page a horizontal scrollbar. `clip`, not `hidden` — `hidden`
  creates a scroll container and silently kills the sticky masthead.
- **`justify-content: safe center`**, never bare `center`. Bare `center` on a
  scroller clips the first card once the row overflows.
- **The carousel is the page script's, and optional.** It clones the panels
  (clones `aria-hidden`, their links out of the tab order), scrolls ~35 px/s,
  stops under the pointer or focus, yields 1.5 s to any manual scroll, wraps,
  and creates the prev/next buttons itself. Without the script or with reduced
  motion the row is the plain scroller above. Changing the script changes its
  CSP hash in `firebase.json` — the test recomputes it.

---

## What this component is not

- **Not a ranking surface.** Google ranks URLs, not sections. This band lives at
  `resumegraph.io/`, which already targets its own term. It strengthens the home
  page; it cannot rank for "two-column resume template".
- **Not topically focused.** Its ~770 crawlable words are job histories about
  nursing and logistics. That is inherent to showing filled résumés and is a
  fair trade — the panels persuade a reader far better than keyword text would.
- **Not an indexable destination.** `Select Template` leaves for
  `app.resumegraph.io`, which serves `x-robots-tag: noindex, nofollow`. The only
  indexable link in the section is the ATS badge, pointing at
  `ats-safe-resume-format`.

The fix for all three is per-template pages at their own URLs. It is not a
change to this component.
