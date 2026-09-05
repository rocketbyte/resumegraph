# marketing-template-gallery — design

## Context

`TEMPLATES` in `libs/core` holds four entries — `harvard`, `executive`,
`meridian`, `cobalt` — each with a `name`, a `description`, a `page` size, a
`columns` count, and an `ats` array of guarantees written for a candidate to
read. `apps/marketing` is already permitted to import `libs/core`.

`apps/web` reads `?template=<id>` on load (`useDesignerState.ts:264`,
`useCareerProfile.ts:136`) and validates it with `TemplateIdSchema`, so a
deep link from the marketing site needs nothing new on the app side.

The binding constraints are the same ones that govern every other change to this
site, and two of them decide the two biggest questions here before taste gets a
vote:

- **CSP** — `script-src 'sha256-…'` names one inline script; `style-src 'self'`
  forbids `style=` and `<style>`; `img-src 'self' data:`.
- **`render.spec.ts` asserts one script per page**, byte-identical across all
  pages so a single hash covers them.
- **The illustration doctrine in `render.ts`** — ordinary markup on the page's
  own tokens, "not screenshots, which go stale in silence and read to a screen
  reader as nothing, and not SVG scenes, which cannot reflow."
- **The home page is the site's ranking surface.** It is the only page with
  external links, it is the one confirmed indexed, and its Core Web Vitals are
  what Search Console will report. Anything added to it is added at that page's
  risk.

## Goals / Non-Goals

**Goals:**

- Show every catalog template as a filled résumé, in both languages.
- Let a decided visitor jump straight into the editor on that template.
- Add crawlable on-topic content without costing layout stability, LCP, or
  weight.
- Bind the gallery to the catalog by test so the two cannot drift.
- Work with a pointer, with a touchscreen, and with a keyboard.

**Non-Goals:**

- Rendering the real template components.
- Any interactivity beyond scrolling and following a link.
- Template previews anywhere but the home page.

## Decisions

### 1. Marketing-owned previews, not the real renderers

**Decision:** each preview is markup authored in `apps/marketing`, echoing the
template's signature — Harvard's centred name block and rule-underlined
headings; Executive's coloured header band and monogram; Meridian's charcoal
crown band over two columns; Cobalt's hexagonal crest beside a serif name.

**Why:** the obvious alternative is already documented as a silent failure.
`libs/resume-templates/src/export/entry.spec.ts` exists because
`renderToStaticMarkup` of those components "produces a document of exactly the
right shape with every field `undefined`, because Craft.js populates node props
in an effect and the server renderer runs none. It does not throw." A marketing
build doing the same thing would emit four correctly-shaped blank résumés and
every test would pass. Importing the library would also add React and Craft.js
to a static site's build and cross an Nx boundary the workspace pins on purpose.

**Alternative considered — pre-render with the export bundle in headless
Chromium at build time:** produces genuinely accurate previews, and is what the
PDF service already does. Rejected for the marketing build: it puts a browser
download and a render step in the critical path of a static site's CI, to
produce four panels whose purpose is to show _style_, not to be pixel-accurate
proofs.

**Consequence — drift is real and must be managed, not denied.** The previews
are an interpretation of the templates, so a redesigned template leaves its
preview stale. Decision 4 makes the _set_ impossible to drift; the _appearance_
is guarded by a review note in the code, not by a test, and that limitation is
stated rather than papered over.

### 2. CSS scroll-snap, no carousel library

**Decision:** the row is `overflow-x: auto` with `scroll-snap-type: x
proximity`, `scroll-behavior: smooth`, and `overscroll-behavior-x: contain`. No
JavaScript.

**Why:** `motion.dev` — or any other library — is a second `<script>`, which the
CSP refuses and `render.spec.ts` fails. That alone settles it. It is also the
better engineering: native scrolling gives momentum, trackpad and touch
gestures, keyboard scrolling, and correct behaviour under reduced motion for
free, and it cannot break the page when script fails to load. `proximity` rather
than `mandatory` so a visitor can rest the row between panels instead of
fighting it back to a snap point.

**Consequence:** no dots, arrows, or autoplay — all need script. A partially
visible fifth panel at the right edge is what signals scrollability, which is
also what a native scroller does on every platform the visitor already knows.

### 3. Hover is an enhancement; the action is always reachable

**Decision:** the `Select Template` link is in the markup for every panel,
always. The blur-and-dim treatment lives inside `@media (hover: hover) and
(pointer: fine)`. Where hover does not exist the action is simply visible. The
link is focusable in document order and its focus style is the site's existing
one.

**Why:** a hover-only control is unreachable on the majority of traffic to a
job-search site, and Google indexes mobile-first. Putting the reveal behind a
hover media query is what keeps the touch rendering from being a permanently
blurred panel with an invisible button — the failure mode of copying a desktop
hover pattern without guarding it.

**Consequence:** the blur is decoration on capable pointers, never the mechanism
by which the action exists.

### 4. The catalog is the source of truth, asserted both ways

**Decision:** the gallery iterates `Object.keys(TEMPLATES)` from `libs/core`.
Preview markup and candidate content are keyed by `TemplateId`. Tests assert
every catalog id has a preview and every preview has a catalog id, in both
locales.

**Why:** the same reason the blog asserts rules and translations in both
directions — a template added to the product should fail the marketing build
rather than quietly not exist on the site, and a removed one should fail rather
than advertise something the app cannot open.

### 5. Reserve the space; never become the LCP element

**Decision:** panels have a fixed aspect ratio and the scroller a fixed height,
both in CSS, so the row occupies its final size from first paint. The gallery is
placed below the hero and after the existing problem section.

**Why:** CLS and LCP are the two metrics this change could plausibly damage, on
the one page whose metrics matter. Reserved space means zero shift by
construction. Placing it below the hero keeps the LCP element the hero heading it
already is — the gallery must not become the largest thing painted in the
viewport, or it inherits responsibility for a metric it cannot control.

### 6. Weight budget: ≤ 6 KB gzipped for the whole gallery

**Decision:** asserted against the built home page in both locales.

**Why:** four filled résumés is the largest block of markup this site would have
added to its most important page. A number that fails the build is the only
version of this constraint that survives contact with a later edit. 6 KB is
roughly 1.5 KB per panel — enough for a name, summary, two roles with bullets,
and a skills line, and not enough for a full two-page résumé, which is the right
pressure: a preview should read as a document at a glance, not be one.

### 7. No structured data for invented people

**Decision:** the gallery emits no `Person`, no `JobPosting`, and no schema
describing a preview candidate. The section is ordinary semantic HTML with a
heading and a list.

**Why:** structured data is a statement to a search engine that something is
true. Marking up four invented candidates as people would be a
misrepresentation, and the request that this change help SEO is precisely a
reason not to do it. The honest SEO gain here is crawlable on-topic prose — the
template names, their real ATS guarantees, résumé vocabulary — which needs no
markup to count.

**Considered and rejected:** an `ItemList` of the templates. Defensible, but the
templates are not independently addressable — there is no per-template URL for a
list item to point at — so the markup would describe a structure the site does
not have.

## Risks / Trade-offs

- **Previews drift from the real templates.** → Decision 1 states this openly.
  The set cannot drift (decision 4); the appearance can. Mitigated by keeping
  previews to each template's _signature_ rather than a faithful copy, so a
  small design change does not falsify them.

- **Four résumés of invented people could read as testimonials.** → The section
  heading and lede name them as template previews, and no name is presented as a
  customer. No quotes, no photos, no company logos.

- **A horizontal scroller can trap page scroll on touch.** →
  `overscroll-behavior-x: contain` and vertical panning left free. Asserted
  visually on a narrow viewport during verification, and the page itself must
  never scroll horizontally.

- **Weight on the ranking page.** → Decision 6, enforced by test.

- **Keyboard users can reach a link inside a horizontally scrolled container and
  lose it visually.** → Panels are scroll-snapped and the browser scrolls a
  focused element into view natively; focus styles are the site's existing
  visible ones, not suppressed.

- **The blur could reduce contrast of text behind the button.** → The treatment
  dims and blurs the _preview_, and the button sits on the site's own solid
  button surface, so its own contrast is unaffected.

## Migration Plan

Additive. One new section on two pages, one new function, one new marker. No
route, canonical, sitemap entry, or stored shape changes; `libs/core` and
`apps/web` are untouched. Rollback is removing the marker and the function, at
which point the page is exactly what it is today.

Ships through the existing marketing deploy job.

## Open Questions

- **Four panels or a partial fifth?** With exactly four templates the row may not
  overflow on a wide desktop, which removes the affordance that it scrolls.
  Resolve by measuring at build: if four fit, the panels widen so the fourth is
  deliberately clipped.
- **Does the ATS guarantee belong on the panel or behind it?** The `ats` lines
  are the most persuasive text in the catalog and the most likely to overflow a
  panel. Resolve while building, against the weight budget.
