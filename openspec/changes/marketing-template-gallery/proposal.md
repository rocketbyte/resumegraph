# marketing-template-gallery

## Why

The product ships four résumé templates — Harvard, Executive, Meridian, Cobalt —
each with a distinct layout and a written ATS guarantee. The commercial site
never shows one. A visitor deciding whether to start is asked to believe that
the output is good without being shown a single line of it.

The catalog is already data in `libs/core`, already carries per-template
guarantees written for a candidate to read, and the app already accepts
`?template=<id>` to open the editor with one preselected. Everything needed to
show the work and route a decided visitor straight into it exists; the landing
page just does not use any of it.

## What Changes

- **A template gallery on the marketing home page, in both languages.** One
  panel per template in the catalog, each showing a filled résumé — a name, a
  summary, dated roles with bullets, skills — so the visitor sees a document
  rather than a layout diagram.

- **Four invented candidates, four different careers**, one per template, so the
  gallery reads as a range of people rather than one résumé restyled four times.
  Invented, on the same basis as the existing mocks: a site promising it will not
  fabricate a candidate's experience cannot advertise itself with a real résumé.

- **A free-scrolling, snapping row**, built from CSS only. No carousel library
  and no script — see the constraint below, which settles this before preference
  does.

- **Hover dims and softens the panel and reveals a `Select Template` action**
  that opens the app at `?template=<id>`, the parameter the editor already
  reads.

- **The action is reachable without hover.** On touch it is always visible; by
  keyboard it is a focusable link in document order. The blur is applied only
  where hovering exists, so a touch visitor never gets a permanently blurred
  panel with an invisible button.

- **The gallery is bound to the catalog in both directions by test.** A template
  added to `libs/core` without a preview fails the build, and a preview for a
  template that no longer exists fails the build — the discipline
  `marketing-rulebook-blog` established for rules and translations.

- **SEO is a requirement of this change, not a hope.** The gallery adds
  crawlable, on-topic prose the page does not currently have — template names,
  their honest ATS guarantees, résumé vocabulary — and it is constrained so it
  cannot pay for that with the things that actually rank: no layout shift, no
  new LCP candidate, no horizontal page scroll, and a stated weight budget.

## Non-goals

- **Not the real template renderers.** `libs/resume-templates` is React plus
  Craft.js and draws correctly only in a browser. Its own test records why:
  `renderToStaticMarkup` "produces a document of exactly the right shape with
  every field `undefined`, because Craft.js populates node props in an effect
  and the server renderer runs none. It does not throw. It renders an empty
  résumé." A marketing build that server-rendered them would ship four blank
  pages and pass. The previews are marketing-owned markup that echoes each
  template's signature.
- **No change to the Nx boundary.** `apps/marketing` continues to depend on
  `libs/core` and `libs/ui-tokens` only. The catalog is read from `libs/core`,
  which is already allowed.
- **No images, no screenshots, no PDF thumbnails.** The site ships no raster
  assets and this does not start.
- **No `Person` structured data, and no schema describing an invented candidate
  as real.** Marking up fabricated people would be a misrepresentation to a
  search engine, which is the opposite of the goal.
- **No template previews on the blog, the affiliate page, or the legal pages.**
- **No editing, filtering, sorting, or zoom.** Every one of those needs script.
- **No change to the templates themselves, the catalog, or the app.**

## Capabilities

### New Capabilities

None. The home page is part of the existing site capability.

### Modified Capabilities

- `marketing-site`: adds requirements for the template gallery — that it shows
  every catalog template and only catalog templates, that each preview is
  markup rather than an image, that the action is reachable without a pointer,
  that it deep-links the app by template id, and that it is held to explicit
  layout-stability and weight budgets so it cannot degrade the page it is meant
  to strengthen.

## Impact

**Code**

- `apps/marketing/src/render.ts` — `renderTemplateGallery(copy)` in the existing
  illustrations section, plus a `<!--TEMPLATE_GALLERY-->` marker replacement in
  `vite.config.mts`, matching how every other generated block reaches the page.
- `apps/marketing/index.html`, `apps/marketing/es/index.html` — the marker and
  its section heading.
- `apps/marketing/src/content.ts`, `content.es.ts` — the section heading and
  lede, the `Select Template` label, and the four invented candidates keyed by
  template id.
- `apps/marketing/src/site.css` — the scroller, the panels, the hover treatment
  behind `@media (hover: hover)`, and focus styles.
- `apps/marketing/src/render.spec.ts` — catalog binding in both directions,
  deep-link correctness, the no-hover reachability rule, and the budgets.

**Reads, does not modify**

- `libs/core` — `TEMPLATES` and `TemplateIdSchema` are read. The catalog, the
  templates, and `apps/web` are untouched.

**Cost and PII**

- **Zero LLM spend.** The previews are authored markup rendered at build time.
- **No PII.** Every candidate shown is invented for the page. No real résumé,
  no customer, no testimonial, and no personal data of any kind enters the
  marketing site.
- **Page weight** is the live risk, since four filled résumés are inline on the
  most important page on the site. It is budgeted in design and asserted by
  test rather than discovered in a Lighthouse run.
