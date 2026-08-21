# billing-components-lib — design

## Context

Two surfaces render the plan catalog today, from two implementations:

|             | `apps/web`                                | `apps/marketing`                      |
| ----------- | ----------------------------------------- | ------------------------------------- |
| Runtime     | React SPA, Vite                           | static HTML, Vite build hook          |
| Plan markup | JSX in `routes/Plans.tsx`                 | template literals in `src/render.ts`  |
| Styling     | `features/plans/plans.css`                | `src/site.css`                        |
| Buttons     | `ui-btn ui-btn--primary`                  | `btn btn--primary`                    |
| Markers     | `<Icon name="check">` from the web UI kit | inline `<svg>`                        |
| Catalog     | `@cvgs/core`                              | `@cvgs/core`, injected as an argument |

They already share the **data** — that was `web-plan-selector` (#26). They do not
share the **markup**, and since `plans-pricing-page` (#50) the markup is where
the pricing rules live: per-month beside billed, a derived saving, retired plans
filtered out, and a working billing-term selector on each surface — React state
in one, a CSS-driven radio group in the other.

Three constraints bound every decision below.

1. **The marketing page must keep shipping no framework runtime.** Its one script
   is an optional comparison slider (`index.html:288`). That property is the
   reason it is a separate app.
2. **`eslint.config.mjs:37` forbids app-to-app imports.** `scope:marketing` may
   depend only on `scope:marketing | core | design`. Sharing requires a library,
   not a relative import.
3. **`scope:design` may depend on nothing but itself** (`eslint.config.mjs:46`).
   That rule is what keeps `ui-tokens` pure CSS, and it is worth keeping.

## Goals / Non-Goals

**Goals:**

- One implementation of the plan card, rendered by both surfaces.
- One stylesheet for it, imported by both surfaces.
- The static surface keeps its zero-runtime property, enforced by a test rather
  than by discipline.
- The static surface remains structurally incapable of starting a checkout.
- No behavior change on either surface. This is a move, not a redesign.

**Non-Goals:**

- React Server Components, a Next.js migration, or any bundler change.
- Client JavaScript on the marketing page.
- A live on-demand calculator on the marketing page. (Term _tabs_ are in scope
  and already ship there — see D3a; they need no script.)
- Unifying the two apps' button or icon systems. That is a larger design-system
  question and this change is deliberately narrower — see D3.
- Any change to prices, terms, allowances, or the meter.

## Decisions

### D1. `renderToStaticMarkup`, not React Server Components

**Decision.** `libs/ui-billing` exports a second entry point,
`@cvgs/ui-billing/static`, which calls `renderToStaticMarkup` from
`react-dom/server`. The marketing build calls it from the `transformIndexHtml`
hook it already runs.

**Why.** RSC exists to draw a server/client boundary and fetch data per request
inside a running application. The marketing page has neither a server nor a
request — it is baked into `index.html` at build time and served as a file.
Every part of RSC's value proposition is inapplicable here, and its cost is a
new bundler pipeline (`@vitejs/plugin-rsc`) or a framework migration.

**Alternatives considered.**

- **Next.js App Router with RSC.** Rejected. It replaces a Vite static build
  with a framework that ships a client runtime, to render a page that needs
  none. It would also move the marketing page's hosting story, which is out of
  scope entirely.
- **An RSC plugin on the existing Vite build.** Rejected. It buys the same HTML
  that `renderToStaticMarkup` produces in one function call, in exchange for a
  substantially newer build pipeline on the surface whose whole job is to be
  boring and crawlable.
- **`renderToString`.** Rejected. It emits hydration markers
  (`<!--$-->`, `data-reactroot`-era attributes) for a hydration that will never
  happen. `renderToStaticMarkup` is the variant that means "this HTML is the
  final artifact".

**Consequence.** `react-dom/server` runs at build time only and emits nothing
into the page. The marketing app gains React as a build dependency, which the
proposal states plainly rather than hiding.

### D2. The library splits _presentational_ from _stateful_, and only ships the first

**Decision.** `libs/ui-billing` contains components that are pure functions of
their props — no `useState`, no `useEffect`, no event handlers of their own.
`TermTabs`'s tab strip, the term price display, the saving badge, the inclusion
list, the on-demand totals, and the card shell all qualify. The **state** that
drives them — which term is selected, what quantity the slider holds, whether a
checkout is in flight — stays in `apps/web`.

**Why.** This is the whole safety property. A component with state cannot be
statically rendered into a page that runs no script: it either crashes the build
or, far worse, renders markup whose interactive half is silently dead. Making
statelessness a property of the _library_ rather than of _each call site_ means
the constraint is checked once, in one place, by one lint rule and one test.

**Alternatives considered.**

- **Share everything, and let marketing render only the subset it wants.**
  Rejected. It puts the "is this safe to statically render?" judgement at every
  call site, which is exactly the kind of rule that holds for two releases.
- **Two component sets, one per surface, sharing only types.** Rejected — that
  is what exists today, and it is the problem.

**Consequence.** `TermTabs.tsx` and `OnDemand.tsx` stay in `apps/web` but shrink
to state containers that render library components. The controls that genuinely
need a script — the quantity slider and its number input — stay in the app,
because the marketing card does not have them and must not. The term selector is
the exception, and D3a explains why it can be shared whole.

### D3. The call to action is a slot, and the static surface cannot fill it with a purchase

**Decision.** `PlanCard` takes `action: ReactNode` and renders it where the
button goes. The app passes its own `<Button>`; the static entry point does not
expose `action` at all — `renderStaticPricing(catalog, appUrl)` constructs the
anchors itself from `planUrl` / `creditsUrl`.

**Why.** Two problems solved at once.

The first is cosmetic but real: the two apps have different button systems
(`ui-btn` versus `btn`) and different icon strategies. A slot means neither has
to move, and this change stays a markup extraction rather than a design-system
merge.

The second is the one that matters. "The commercial page holds no session and
starts no checkout" is a `marketing-site` requirement. If the slot were open on
the static path, a future caller could pass a control that tries to purchase —
and on a page with no runtime it would render as a dead button, which is worse
than either alternative because it looks like it works. By not exposing `action`
on the static entry point, the static surface cannot express a purchase. The
guarantee moves from a rule someone must remember into a function signature.

**Alternatives considered.**

- **`action: PlanAction` as a discriminated union (`link` | `purchase`).**
  Rejected as the primary mechanism. It types the _shape_ of the action but
  still lets the static caller construct a `purchase`; the check would have to
  be a runtime assertion. Narrowing the entry point is stronger and simpler.
- **Two card components, `PlanCardLink` and `PlanCardPurchase`.** Rejected.
  The two would drift in exactly the way this change exists to stop.

### D3a. The term selector is markup plus CSS, not a component that needs a handler

**Decision.** The card's term selector is a radio group. Every term's figures are
rendered into the card and CSS reveals the checked one. The library owns that
markup; the marketing page ships it as-is, and the application binds React state
to the same structure when it needs to know which term is selected.

**Why.** It is what makes a _working_ term selector possible on a page that runs
no script, which is otherwise the sharpest edge of D2. Nothing is computed when a
term is chosen, because nothing needs to be — all three answers are already in
the markup, and the browser's own radio behaviour does the rest. It also brings
native grouping and native arrow-key navigation, which an ARIA tablist would have
to reimplement in JavaScript.

**Why not ARIA tabs.** `role="tab"` promises a script that manages panels and
focus. On the static page there is none, so the roles would describe behaviour
that does not exist — worse than plain markup, because assistive technology would
be told to expect it.

**Consequence.** The reveal is one CSS rule per term, which can drift from the
catalog: a term added with no matching rule would render a panel nothing can
show. A test asserts every `BILLING_TERMS` entry is covered, so that drift fails
a test rather than silently hiding a price.

**Note.** The on-demand _calculator_ does **not** get the same treatment and stays
off the static page. Its total depends on a quantity the visitor invents, so
there is no finite set of answers to pre-render — the distinction is whether the
control is choosing among known values or computing a new one.

### D4. A new `scope:ui` tag, beside `scope:design` rather than replacing it

**Decision.** `libs/ui-billing` is tagged `scope:ui`, `type:lib`. Constraints:

```
scope:ui        -> scope:ui, scope:core, scope:design
scope:web       -> ... + scope:ui
scope:marketing -> ... + scope:ui
scope:design    -> scope:design          (unchanged)
```

**Why.** The library needs `@cvgs/core` for the catalog and `@cvgs/ui-tokens`
for the CSS custom properties it styles against. Granting that by loosening
`scope:design` would let `ui-tokens` — a file of CSS variables — start importing
domain code, which is the rule's entire purpose. A second tag costs four lines
and keeps the existing guarantee intact.

**Alternatives considered.**

- **Tag the library `scope:design` and relax that constraint.** Rejected, above.
- **Put the components in `libs/core`.** Rejected outright. `libs/core` is
  framework-free by architectural rule — its only dependency is `zod`. React
  components there would break the constraint the whole architecture rests on.

### D5. The stylesheet ships from the library, imported the way tokens already are

**Decision.** `libs/ui-billing` exports `./billing.css`. Both surfaces import it
from their existing CSS entry:

- `apps/web/src/styles.css` — `@import '@cvgs/ui-billing/billing.css';`,
  alongside the `@cvgs/ui-tokens/tokens.css` import already on line 4.
- `apps/marketing/src/site.css` — the same line. Marketing loads `site.css` via
  `<link rel="stylesheet">` (`index.html:41`), and Vite processes it, so the
  import resolves identically.

**Why.** It is the pattern `ui-tokens` already established and both apps already
consume, so it introduces no new mechanism. The `.plan*` rules stop being two
files kept in step by a comment.

**Consequence.** The rules move out of `apps/web/src/features/plans/plans.css`
and `apps/marketing/src/site.css`. Whatever is genuinely surface-specific — the
marketing card's dashed one-off treatment, the app page's layout — stays behind.

### D6. The library owns the pricing rules' tests before either app drops them

**Decision.** The rules currently asserted twice — per-month-and-billed
together, savings derived not authored, no retired plan advertised, no
"unlimited" while a cap is enforced — become the library's test suite. Each
app's suite keeps only what is genuinely its own: the app tests interaction and
checkout; marketing tests that the built page contains the rendered output and
no script.

**Why.** Collapsing two suites into one is where coverage quietly disappears.
Sequencing it explicitly — library asserts it, _then_ the app stops — makes the
deletion visible in review as a deletion, not as a refactor.

### D7. Marketing's HTML assertions parse rather than string-match

**Decision.** Where a marketing test currently asserts on a substring of hand-
written HTML, it asserts on parsed markup — an element, an attribute, a text
content — instead.

**Why.** `renderToStaticMarkup` will not reproduce the whitespace or attribute
order of the template literals it replaces. A dozen `toContain` assertions will
break at once, and the fast way to make them pass again is to weaken them into
assertions that hold for almost any output. Deciding the assertion style up
front is what stops that.

## Risks / Trade-offs

- **A stateful component reaches the static path** → D2 keeps state out of the
  library entirely; a test asserts the built `index.html` contains no module
  script, so a runtime arriving by any route fails the build rather than
  shipping a dead control.
- **Coverage is lost while merging the two test suites** → D6 sequences it:
  the library's assertions land before either app's are removed, and the
  removals are reviewed as removals.
- **Rewritten HTML assertions become weaker than the ones they replace** → D7
  fixes the assertion style before the rewrite, so "make it pass" cannot quietly
  mean "assert less".
- **The marketing app now depends on React to build.** Accepted, and stated in
  the proposal. Nothing reaches the page, but the build graph is genuinely
  larger, and a project whose value is being small should not acquire that
  silently.
- **A slot is an extension point, and extension points attract features.** The
  narrow static entry point (D3) is what keeps "no checkout here" true; if a
  later change widens it for convenience, the guarantee goes with it. The
  `marketing-site` scenario is what should fail if that happens.
- **Two surfaces still differ in ways this change does not fix** — button
  classes, icon strategy, the dashed one-off card. Deliberate: unifying them is
  a design-system change, and bundling it here would make a mechanical
  extraction into a visual redesign nobody asked for.

## Migration Plan

No data migration — this change touches no schema, endpoint, or stored document.
Deployment is ordinary: both apps build from the new library, and a rollback is
a revert, since no persisted state moves.

The order that matters is within the implementation, and it is D6's: the library
and its tests exist first; each surface then switches to it and drops its own
markup and the assertions the library now owns. At no point is a rule asserted
in zero places.

## Open Questions

- **Does the marketing card keep its `plan--oneoff` dashed treatment?** It is
  the one visual difference the two surfaces deliberately maintain, and the
  library could own it as a variant or leave it in `site.css`. Leaning toward
  leaving it in `site.css` — it is a marketing-page emphasis decision, not a
  fact about a plan.
- **Should `libs/ui-billing` be named for the surface it serves rather than the
  domain?** `ui-billing` reads as "billing UI"; the components are really
  _catalog presentation_ and are used on a pricing page, not a billing screen.
  `ui-pricing` may be the more accurate name. Worth settling before the
  directory exists, since renaming a published path alias afterwards is noise.
