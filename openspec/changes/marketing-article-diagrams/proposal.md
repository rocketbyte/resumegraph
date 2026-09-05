# marketing-article-diagrams

## Why

The seven rulebook articles are seven walls of type. Each one explains a
**mechanism** — how a parser loses a two-column layout, what a six-second scan
actually lands on, where a keyword travels from and what it has to match when it
arrives — and a mechanism is the one thing prose is worst at describing and a
drawing is best at.

The site already knows this. `render.ts` carries an illustrations section whose
mocks show the product's own mechanics as ordinary markup, and the home page is
markedly easier to understand than the blog because of them. The blog got the
rulebook and none of the pictures.

There is a second reason, and it is not decoration. These articles are the
site's only organic search surface. A reader arriving from a search for "ATS
resume format" lands on 700 words with no visual anchor, and the thing that
would make the page memorable — a small figure showing the two-column layout
collapsing into scrambled text — is exactly the thing that would also make it
_understood_.

## What Changes

- **One diagram per article, seven in total**, rendered above the article body
  in both languages. The figure shows the mechanism the article is about:

  | Article       | What the figure shows                                              |
  | ------------- | ------------------------------------------------------------------ |
  | `ats-format`  | a two-column layout read in the wrong order, text interleaving     |
  | `sections`    | blocks reordering into the order a screener expects                |
  | `impact`      | a flat bullet gaining a number and a result                        |
  | `keywords`    | terms travelling from a posting into a resume, matching on arrival |
  | `dates-voice` | a ragged date column resolving into one consistent format          |
  | `length`      | a page count settling against the relevance it carries             |
  | `six-seconds` | a scan path sweeping a page, resting only where it lands           |

- **They are markup, not images** — and specifically the _same kind_ of markup
  the home page mocks already are: elements on the existing design tokens, not
  an SVG scene. `render.ts` states the reason and it still holds — a screenshot
  goes stale in silence and reads to a screen reader as nothing, and an SVG
  scene cannot reflow. A figure made of elements reflows, honours text zoom,
  and inherits the type scale. The site continues to ship no raster images.

- **The motion lives in `site.css`.** The deployed CSP settles the technique
  before taste gets a vote: `script-src` is a single `sha256` hash and
  `style-src` is `'self'`, so there is no animation library, no inline
  `style=`, and no second `<script>` — a constraint the test suite already
  asserts page by page.

- **Stillness is a first-class rendering, not a fallback.** Under
  `prefers-reduced-motion: reduce` the figure holds its **final, legible
  state** — the layout already collapsed, the keywords already landed — rather
  than disappearing or freezing mid-transition. A reader who asked for no
  movement still gets the explanation.

- **Each figure carries its meaning as an accessible name.** `role="img"` with
  a localised label that says what the drawing shows, following the existing
  mocks, so assistive technology receives the picture rather than a stream of
  decorative fragments.

- **A test binds a figure to every article.** Adding a dimension to the rulebook
  produces an article, and an article without a diagram fails — the same
  both-directions discipline `marketing-rulebook-blog` established for rules and
  translations.

## Non-goals

- **No illustration on the blog index or the commercial pages.** The index is a
  list of questions and a figure per row would compete with the titles; the home
  page already has its mocks.
- **No mascot, character, or brand illustration system.** The figures explain
  the mechanism at hand. A visual language for the brand is a different change
  with a different owner.
- **No per-article art direction.** Seven figures drawn from one small
  vocabulary of shapes and one motion grammar, so they read as a set and so the
  eighth is cheap to add.
- **No raster assets, no icon font, no sprite sheet, and no animation
  dependency.** Not a preference — three of the four are refused by the deployed
  CSP.
- **No scroll-driven or interactive animation.** Both need script under this
  CSP. The figures loop or settle on their own.
- **No change to article prose, the rulebook, or the generated rule cards.**

## Capabilities

### New Capabilities

None. The blog is part of the existing site capability and gains behaviour here
rather than becoming a second thing.

### Modified Capabilities

- `marketing-site`: adds requirements covering the per-article figure — that
  every published article carries one, that it is markup rather than an image,
  that it carries an accessible name in the page's language, and that a reduced
  motion preference is served a still figure that still explains.

## Impact

**Code**

- `apps/marketing/src/render.ts` — a `renderArticleFigure(key, locale)` in the
  existing illustrations section, and a call site in `renderArticle`.
- `apps/marketing/src/site.css` — the figure's layout and its `@keyframes`,
  plus a fourth `prefers-reduced-motion` block alongside the three that exist.
- `apps/marketing/src/blog.ts` (or a sibling) — the localised accessible name
  per article, keyed by `ArticleKey` so a new dimension fails a test for the
  missing label rather than shipping an unlabelled figure.
- `apps/marketing/src/render.spec.ts` — figure-per-article, accessible name in
  both locales, still-state under reduced motion, and the existing
  one-script-per-page assertion left holding.

**Not affected**

- `libs/core` is read, not modified. The rulebook, the article prose, the rule
  cards, and the structured data are untouched.
- No route, slug, sitemap entry, or canonical URL moves.
- `apps/web` and `apps/api` are not involved.

**Cost and PII**

- **Zero LLM spend.** No agent, no model call, no prompt — the figures are
  authored markup rendered at build time.
- **No PII.** The articles contain no personal data and none is introduced.
  The figures illustrate the rulebook's dimensions using invented content, held
  to the same rule as the home page mocks: a page promising not to fabricate a
  candidate's experience cannot illustrate itself with a real resume.
- **Page weight** is the real budget here, and it is stated as a constraint in
  design rather than left to discover: the figures are inline, so each one is
  paid for on every article view and never cached separately.
