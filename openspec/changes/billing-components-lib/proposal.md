# billing-components-lib

## Why

`plans-pricing-page` (#50) shipped **two renderers over one catalog**, and said so:
its `design.md` decision 8 accepted duplicated markup because the app renders
React and the marketing page renders a build-time HTML string. That was
defensible when a marketing card was a name, a price, and a bullet list.

It is not defensible now. The card that shipped carries a per-month rate **and**
the amount actually billed, a saving derived from the catalog, a retired-plan
filter, and a working billing-term selector. Every one of those rules is
currently written twice and asserted twice:

- "per month and billed, never one without the other" is a rule in
  `TermTabs.tsx` and again in `render.ts`, with a test in each app;
- `plan__billed`, `plan__saving`, `plan__flag` are declared in
  `apps/web/src/features/plans/plans.css` and again in
  `apps/marketing/src/site.css`, kept in step by a comment;
- "advertise nothing retired" is `offeredPlans()` called from two places, and a
  third caller would be an easy thing to forget;
- the term selector exists in both — React state in `TermTabs.tsx`, a CSS-driven
  radio group in `render.ts` — presenting the same three terms, the same two
  figures each, and the same derived saving, from two unrelated implementations.

This is the failure `web-plan-selector` (#26) was created to fix — two
differently-shaped presentations of one catalog, drifting — reintroduced one
layer below where #26 was looking. #26 unified the **data**. It left the
**markup** duplicated, and the markup is now where the pricing rules live.

## What Changes

- **A new library, `libs/ui-billing`, owns the plan card.** The card, the term
  pricing, the derived saving, the inclusion list, and the on-demand statement
  are React components there. Both surfaces render those components; neither
  writes plan markup of its own.

- **The call to action is a slot.** The card renders what a plan _is_; the
  caller supplies what pressing it _does_. The marketing page passes an anchor
  to `/plans?plan=pro&term=quarterly`; the app passes a control that starts the
  real checkout. The static page still holds no session and still starts no
  checkout — that rule is unchanged and is now structural rather than
  duplicated.

- **The marketing page renders the components at build time**, with
  `renderToStaticMarkup` inside the `transformIndexHtml` hook it already runs.
  The output is HTML in `index.html`, exactly as today. **BREAKING** for
  `apps/marketing/src/render.ts`: `planCard` and `creditsCard` are deleted, and
  `renderPricing` becomes a call into the shared components.

- **The pricing stylesheet moves to the library**, so the class names stop being
  a coordination agreement between two files and become one file both surfaces
  import.

- **A new Nx scope** lets the library depend on `libs/core` and
  `libs/ui-tokens`. `scope:design` may currently depend only on `scope:design`,
  which keeps `ui-tokens` pure CSS — that rule stays exactly as it is, and the
  new scope sits beside it rather than relaxing it.

- **Interactive parts stay in the app — except where CSS can carry them.**
  `OnDemand` holds state, and a component that calls `useState` cannot be
  statically rendered into a page with no runtime. The library exports the
  stateless halves — the tab _strip_ as markup, the price _display_, the total
  _display_ — and the app keeps the state that drives them.

  The **billing-term tabs are the exception worth naming**: the marketing page
  already renders them as a radio group revealed by CSS, with every term's
  figures in the markup. The library must keep that working, which means the
  card's term markup has to stay expressible without a handler — the app binds
  React state to the same markup, the static page lets the browser do it.

## Non-goals

- **No React Server Components, no Next.js, no bundler change.** RSC exists to
  put a server/client boundary and request-time data fetching into a running
  application. This page has no server and no request: it is baked to HTML at
  build time. `renderToStaticMarkup` is the tool for that, and it drops into the
  build hook that already exists.

- **No client JavaScript on the marketing page.** The before/after comparison
  slider stays the only script on it, and stays optional.

- **No hydrated island, and still no calculator, on the marketing page.** The
  billing-term tabs there are **radio inputs revealed by CSS** — every term's
  figures are already in the markup, so choosing one computes nothing and needs
  no script. The on-demand _calculator_ is different and stays absent: its total
  depends on a quantity the visitor invents, which genuinely cannot be
  pre-rendered. That card keeps stating the unit price and linking to the page
  that can compute.

- **No change to prices, terms, allowances, or what a plan enforces.** Nothing
  in this change touches the catalog's values or the meter.

- **No database.** Plan data still comes from `libs/core`. The Firestore
  overlay is a separate, later change with its own open questions.

- **No change to what the app's page does.** `/plans` behaves identically. Only
  the location of the markup moves.

## Capabilities

### New Capabilities

None. `billing-components` and `libs/ui-billing` are introduced by `checkout-page` (#51),
which needed the priced-selection summary first and so created the library.

### Modified Capabilities

- `billing-components`: the library gains the **plan card** — its markup, its styling, and the
  rule that the same catalog entry renders identically on every surface — and gains the
  constraint that nothing in it may require a client runtime to render its content, which is
  what lets the build-time static renderer emit the card as HTML. The library itself, the
  `OrderSummary`, the catalog-derivation rule, the dependency bounds, and the call-to-action
  slot are #51's and are not restated here.

- `marketing-site`: the pricing section is rendered from the shared components
  rather than from page-local markup. The existing guarantees — content present
  without script, prices derived from the catalog, no checkout started here —
  are unchanged in meaning and gain a scenario binding them to the shared
  components, so a component that needs a runtime cannot satisfy them.

- `monorepo-workspace`: the project layout gains the library, and the enforced
  dependency boundaries gain the scope that may depend on the domain library and
  the token library. **Note:** this spec currently states the workspace contains
  "exactly four projects", which has been untrue since `apps/marketing` and
  `libs/ui-tokens` were added; this change corrects that enumeration in passing
  rather than leaving a requirement nobody could satisfy.

`plan-selection` is deliberately **not** modified. Its requirements describe what
the page does, and this change moves where its markup lives without altering a
single one of them.

## Impact

**Code**

- `libs/ui-billing/` — **new**. Components, their stylesheet, and their tests.
- `apps/web/src/routes/Plans.tsx` — renders the shared card; keeps the state,
  the checkout call, the busy and failure handling.
- `apps/web/src/features/plans/` — `TermTabs.tsx` and `OnDemand.tsx` keep their
  state and delegate their markup; `plans.css` loses everything shared.
- `apps/marketing/src/render.ts` — `planCard` / `creditsCard` deleted;
  `renderPricing` becomes a static render of the shared components.
- `apps/marketing/src/site.css` — loses the duplicated `.plan*` rules.
- `eslint.config.mjs` — the new scope and its constraint.

**Contracts and data**

- None. No schema, no endpoint, no stored document, and no URL shape changes.
  `planUrl` and `creditsUrl` keep their current output, which is what keeps
  every existing marketing link valid.

**Dependencies**

- `apps/marketing` gains `react` and `react-dom` as **build-time** dependencies.
  Both are already in the workspace, and neither reaches the built page — but a
  project whose value is being small now depends on React to build, and that is
  worth stating out loud rather than discovering later.

**Cost**

- **Zero LLM spend.** No model call, no endpoint. Marketing build time grows by
  one static render of a handful of components.

**PII**

- None. These components receive catalog entries and a rendered action. The
  marketing surface passes no identity at all; the app surface passes what
  `plan-selection` already permits. No component receives a uid, an amount, or a
  provider reference.

**Risk**

- **A shared component can smuggle a runtime onto the static page.** A
  `useState` added to a card that marketing renders either crashes the build or,
  worse, renders markup whose interactive part is silently dead. This is the
  central risk of sharing at all, and it is held by a requirement plus a test
  asserting the built HTML carries no module script — not by review.
- **Collapsing two test suites can quietly delete coverage.** The pricing rules
  are currently asserted twice. The library's suite must own each rule _before_
  either app's suite stops asserting it, or the change silently trades
  duplication for absence.
- **`renderToStaticMarkup` does not emit the HTML a human wrote.** Attribute
  order and inter-element whitespace differ, and several marketing tests assert
  on substrings of the built HTML. Rewriting those assertions carelessly is the
  easy way to weaken them into tests that pass on anything.
- **A slot is a hole in the type system if it is typed loosely.** `action:
ReactNode` would let a surface pass anything, including a control that starts
  a checkout on the page that must not have one. The slot should be typed
  narrowly enough that the static surface cannot express a purchase.
