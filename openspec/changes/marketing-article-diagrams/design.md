# marketing-article-diagrams — design

## Context

Seven generated articles under `/blog` and `/es/blog` currently render as
`lede → sections → outro → rule cards → sources`. Nothing between the headline
and 700 words of prose.

Three constraints are already settled by the deployed site and are inputs here,
not choices:

- **CSP.** `script-src 'sha256-…'` names exactly one inline script;
  `style-src 'self'` forbids `style=` attributes and `<style>` blocks;
  `img-src 'self' data:`. An animation library, an inline transform, and a
  second script are each refused before they are evaluated on merit.
- **One script per page**, asserted in `render.spec.ts` for all fourteen pages,
  with the bodies required to be byte-identical so a single CSP hash covers
  them. Any approach needing script fails a test that exists precisely to stop
  it.
- **The illustration doctrine already written in `render.ts`.** The home page
  mocks are "ordinary markup styled by the same tokens as the rest of the page —
  not screenshots, which go stale in silence and read to a screen reader as
  nothing, and not SVG scenes, which cannot reflow." This change is bound by
  that sentence, and the second half of it is the one that decides the
  technique.

`prefers-reduced-motion: reduce` is honoured in three places in `site.css`
already, so the pattern for it exists and should be extended rather than
reinvented.

## Goals / Non-Goals

**Goals:**

- Each of the seven articles opens with a figure that shows its mechanism.
- The figure reflows, honours text zoom, and inherits the type scale — it is
  part of the page, not a picture pasted onto it.
- Reduced motion yields a **still figure that still explains**, not a blank or a
  frozen half-transition.
- One vocabulary of shapes and one motion grammar across all seven, so the
  eighth costs almost nothing.
- The figure-per-article invariant is enforced by test, in both locales.

**Non-Goals:**

- Interactivity, scroll-linking, or hover-driven motion (all need script).
- Any figure outside the article pages.
- A reusable brand illustration system.

## Decisions

### 1. Elements and CSS, not SVG

**Decision:** figures are built from the same element vocabulary as the existing
mocks — a bounding `figure`, rows, blocks, chips — styled by class in
`site.css`.

**Why:** `render.ts` rejects SVG scenes for a stated reason: they cannot reflow.
An SVG `viewBox` fixes an internal coordinate system, so at 200% text zoom the
figure's labels scale with the drawing rather than with the reader's setting,
and on a 320px viewport the scene shrinks instead of rewrapping. Element-based
figures inherit `--text-sm`, wrap, and respond to zoom like the rest of the
article.

**Alternative considered — inline SVG:** genuinely better for one figure
(`six-seconds`, whose scan path is a curve). Rejected because a single exception
becomes the precedent, and because the scan path is expressible as a positioned
marker moving between resting points, which is what the article is actually
about — where the eye _lands_, not the curve it travels.

**Alternative considered — one `<img>` per article referencing a static SVG
file:** cacheable and keeps HTML small, but it is a picture again: no reflow, no
token inheritance, and it goes stale silently when the tokens move. Also
reintroduces a network request per article on a site with none.

### 2. The final state is the base state; the animation plays _toward_ it

**Decision:** every figure's resting CSS **is** its explanatory end state. The
animation is defined to begin from a displaced position and arrive at that
state, rather than the CSS describing a start that motion carries away from.

**Why:** this makes reduced motion free and correct by construction. Disabling
the animation leaves the element exactly where the animation would have left
it — the layout already collapsed, the keywords already landed. The alternative,
where CSS holds the "before" and the animation supplies the "after", degrades to
a figure that shows only the setup and never the point, which is worse than no
figure at all.

It also removes a whole class of bug: any figure that fails to animate — a
reduced-motion reader, an old engine, a paint the browser skipped because the
element was offscreen — still reads correctly.

**Consequence for the reduced-motion block:** it only ever needs to switch
`animation: none`. It never needs to restate geometry, which is what keeps the
fourth block the same shape as the three that exist.

### 3. Motion grammar: settle once, then rest

**Decision:** figures animate on a single finite cycle where the mechanism has a
natural end (`sections` reordering, `impact` gaining its number,
`dates-voice` resolving), and loop slowly only where the mechanism is inherently
repeating (`six-seconds` scanning, `keywords` travelling). Loops carry a
generous pause between cycles.

**Why:** a permanently animating figure beside body text competes with reading.
The articles are long-form and someone is trying to read them. A figure that
resolves and stops is an illustration; one that never stops is an advertisement
in the margin.

**Trade-off:** a reader who arrives mid-article and scrolls up has missed a
finite animation and sees only the end state. Accepted — the end state is the
explanation, per decision 2, so nothing is lost but the reveal.

### 4. Accessible name per figure, keyed by `ArticleKey`

**Decision:** `role="img"` plus `aria-label`, with the label held in a
`Record<Locale, Record<ArticleKey, string>>` next to the article copy. Inner
elements are `aria-hidden`.

**Why:** this is what the existing mocks do, and the reason given there applies
unchanged — assistive technology should receive the picture's meaning, not a
stream of decorative fragments. Keying by `ArticleKey` means a new rulebook
dimension fails a test for a missing label rather than shipping a figure that
announces nothing.

The label states what the figure _shows_, not that a figure exists: "A
two-column layout read straight across, interleaving the two columns into one
scrambled line" — not "Diagram".

### 5. Page-weight budget, stated up front

**Decision:** a budget of **≤ 1.5 KB gzipped per article page**, asserted by
test against the built output.

**Why:** the figure is inline, so it is paid on every article view and never
cached separately. This session already saw an inline path cost +963 B gzipped
per page and get halved by choosing the right level of detail; the same
discipline applies here and is cheaper to enforce as a number than as a
judgement. The budget is per page, not total, because that is what a reader
downloads.

### 6. `renderArticleFigure` lives in the illustrations section

**Decision:** one exported function in the existing illustrations block of
`render.ts`, dispatching on `ArticleKey`, called from `renderArticle` between
the lede and the body.

**Why:** it is the same kind of thing as `requirementMock` and
`renderDocumentMock` and belongs beside them under the same doc comment. The
call site sits after the lede because the lede is the answer to the search
query, and a figure between the headline and the answer delays the thing the
reader came for.

## Risks / Trade-offs

- **Seven bespoke figures is seven times the surface for CSS drift.** →
  One shared block of layout primitives; per-figure rules limited to which
  primitives appear and what the motion does. The vocabulary is capped in
  review: if an eighth figure needs a new primitive, that is a signal the
  vocabulary is wrong, not a reason to add one.

- **A figure can lie.** The `length` article deliberately disagrees with some
  outside guidance, and a figure that oversimplifies would contradict the prose
  it sits above. → Each figure is reviewed against its article's own claims, and
  the accessible name is written from the article, not from the drawing.

- **Motion beside text is a reading cost even when tasteful.** → Decision 3
  bounds it; figures that loop are the exception and are slow with long pauses.

- **The reduced-motion path is easy to get wrong and hard to notice.** → It is
  asserted, not eyeballed: a test renders with the query applied and checks the
  figure still carries its explanatory state.

- **CSS animation on `top`/`left`/`width` would cost layout on every frame.** →
  Motion is restricted to `transform` and `opacity`, which the compositor can
  handle without reflow. This is a review rule, not a hope.

- **Budget creep.** → The 1.5 KB assertion fails the build rather than showing
  up later as a slower page.

## Migration Plan

Additive and reversible. No route, slug, canonical, sitemap entry, or stored
shape changes; nothing is deleted. Rollback is deleting `renderArticleFigure`
and its call site — the articles render exactly as they do today.

Deploys through the existing marketing job, which republishes the static site.

## Open Questions

- **Does `six-seconds` read without a path?** Decision 1 asserts the resting
  points carry the meaning. If the built figure disproves that, the honest
  resolution is to change what that figure shows — not to introduce an SVG
  exception.
- **One figure or two for `length`?** That article argues with its sources; it
  may need the figure to show the disagreement rather than a single answer.
  Resolve while drawing it, not now.
