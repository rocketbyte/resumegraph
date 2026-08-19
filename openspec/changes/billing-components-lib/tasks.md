## 1. The library exists and is reachable

- [ ] 1.1 Settle the library's name before the directory exists (`design.md`, Open Questions).
      The proposal assumes `libs/ui-billing`; `ui-pricing` is the more accurate reading, since
      these components present a **catalog** and are used on a pricing page rather than on a
      billing screen. Renaming a published path alias afterwards is pure noise, so decide now.
      Every task below says `ui-billing` and means whichever name is chosen.
- [ ] 1.2 Scaffold `libs/ui-billing` as an Nx library with `build`, `lint`, `test` and
      `typecheck` targets, tagged `scope:ui` + `type:lib`, exposed as `@cvgs/ui-billing`.
- [ ] 1.3 Two entry points, deliberately separate (`design.md` D3): `@cvgs/ui-billing` for the
      components, `@cvgs/ui-billing/static` for the build-time renderer. The split is what keeps
      `react-dom/server` out of the application's client bundle — one import boundary, not a
      bundler exclusion someone has to maintain.
- [ ] 1.4 `eslint.config.mjs`: add `scope:ui` → `scope:ui | core | design`, and add `scope:ui`
      to what `scope:web` and `scope:marketing` may depend on. **Do not touch the
      `scope:design` constraint** (`design.md` D4) — it is what stops a file of CSS variables
      acquiring a dependency on domain code, and this change has no reason to weaken it.
- [ ] 1.5 Tests for the boundary itself: an import from an app into the library fails lint; an
      import of the library from either app passes; the token library still may depend on nothing.
      Boundaries that are only asserted by the config are boundaries nobody notices breaking.

## 2. The components

- [ ] 2.1 Move the plan card's markup into the library: the card shell, the head, the tagline,
      the inclusion list, the featured treatment. Inline the check/sparkle SVG rather than
      reaching for either app's icon kit — `apps/web`'s `Icon` is unreachable by rule, and
      `render.ts` already inlines its own.
- [ ] 2.2 Move the term price display: per-month rate **and** billed amount, together, at a size
      difference that hides neither. This is the rule the change exists to stop writing twice —
      it currently lives in `TermTabs.tsx` and again in `render.ts`.
- [ ] 2.3 Move the saving badge, rendering a computed `TermSaving` in money and percent. The
      library takes the computed value; it does not compute one. `termSaving` stays in
      `libs/core`, which is the only place that arithmetic may live.
- [ ] 2.4 Move the on-demand presentation — unit price, what a credit grants, the minimum, the
      total display. **The slider and the number input do not move** (`design.md` D2): they are
      controls, the marketing card has none, and a control rendered into a page with no runtime
      is a dead control that looks live.
- [ ] 2.5 Move the term tab **strip** as markup, taking the selected term and a per-tab handler
      as props. Roving arrow keys and `aria-selected` management stay with the application,
      which is the surface that can run them.
- [ ] 2.6 `action: ReactNode` on the card, rendered in the action position. The card renders what
      a plan **is**; the caller decides what choosing it **does**. This is also what lets the two
      apps keep their different button systems without this change becoming a design-system
      merge (`design.md` D3).
- [ ] 2.7 Assert statelessness mechanically, not by review: a lint rule (or a test over the
      library's own source) that no component exported for static rendering calls `useState`,
      `useEffect`, or touches a browser global. This is the single property everything else
      rests on.
- [ ] 2.8 `libs/ui-billing/src/billing.css` — the shared `.plan*` rules, styling against
      `@cvgs/ui-tokens` custom properties and introducing none of its own. Exported as
      `./billing.css`, the way `ui-tokens` already exports `./tokens.css`.

## 3. The static rendering entry point

- [ ] 3.1 `@cvgs/ui-billing/static` exports a renderer that takes the catalog and the app URL and
      returns HTML, via `renderToStaticMarkup`. **Not `renderToString`** (`design.md` D1): that
      emits hydration markers for a hydration that will never happen.
- [ ] 3.2 The static renderer builds its own calls to action, as links, from `planUrl` /
      `creditsUrl`. It **accepts no caller-supplied action** — that signature is what makes
      "the commercial page starts no checkout" a fact about the type rather than a rule someone
      has to remember (`design.md` D3).
- [ ] 3.3 Move `planUrl` and `creditsUrl` into the library beside the renderer that uses them.
      Their output must not change: every existing marketing link stays valid, and the
      `app-url.spec.ts` assertions move with them unchanged.
- [ ] 3.4 Library tests own the shared rules (`design.md` D6): per-month and billed both present;
      the saving equals the computed value; no retired plan rendered; no "unlimited" while a cap
      is enforced; a static call to action carries a catalog entry and nothing else.
- [ ] 3.5 A test that the statically rendered output contains **no interactive control** — no
      `<input>`, no `<button>`. A dead control on a scriptless page is worse than an absent one,
      because it looks like it works.

## 4. The application renders the library

- [ ] 4.1 `routes/Plans.tsx` renders the library's card, passing its own `<Button>` as the
      action. The state, the checkout call, the busy handling, and the failure message all stay
      exactly where they are — this task moves markup and nothing else.
- [ ] 4.2 `features/plans/TermTabs.tsx` and `OnDemand.tsx` shrink to state containers over the
      library's displays, keeping the controls, the roving arrow keys, and `aria-valuetext`.
- [ ] 4.3 `features/plans/plans.css` keeps only what is the page's own — the page header, the
      grid, the grandfathered note. Everything shared is deleted, not commented out.
- [ ] 4.4 `apps/web/src/styles.css` imports `@cvgs/ui-billing/billing.css`, beside the
      `@cvgs/ui-tokens/tokens.css` import already on line 4.
- [ ] 4.5 `Plans.spec.tsx` keeps its **behavior** assertions — term selection, calculator
      arithmetic, break-even both directions, address-selects-never-charges, keyboard operation,
      loading and failure — and drops only the presentation rules the library now asserts. Each
      deletion is reviewable as a deletion (`design.md` D6).

## 5. The commercial page renders the library

- [ ] 5.1 `render.ts`: delete `planCard` and `creditsCard`; `renderPricing` becomes a call into
      `@cvgs/ui-billing/static`. This is the deletion the whole change is for.
- [ ] 5.2 Structured data keeps quoting the **billed** amount for a plan's default term, not the
      per-month rate. It reads the catalog directly and does not depend on the components — worth
      re-checking after the move, because a rich result nobody looks at is where a wrong price
      survives longest.
- [ ] 5.3 `site.css` drops the duplicated `.plan*` rules and imports
      `@cvgs/ui-billing/billing.css` instead. Genuinely page-specific treatment — the dashed
      one-off card — stays here (`design.md`, Open Questions).
- [ ] 5.4 `apps/marketing/package.json` gains `react` and `react-dom` as build-time dependencies,
      and the proposal's statement that this project now depends on React to build is accurate
      rather than discovered later.
- [ ] 5.5 Rewrite `render.spec.ts`'s HTML assertions to parse rather than string-match
      (`design.md` D7). `renderToStaticMarkup` will not reproduce the template literals'
      whitespace or attribute order, a dozen assertions will break at once, and the fast way to
      make them pass is to weaken them into assertions that hold for any output. Decide the style
      before the rewrite.
- [ ] 5.6 A test over the **built** `index.html` asserting it loads no framework runtime and that
      the pricing is present with scripting disabled. The comparison slider stays the page's only
      script.

## 6. Close-out

- [ ] 6.1 `openspec validate billing-components-lib --strict` passes.
- [ ] 6.2 `pnpm nx run-many -t lint test typecheck` passes for `core`, `web`, `marketing`, and
      the new library.
- [ ] 6.3 `pnpm nx run marketing:build`, then diff the generated pricing markup against the
      pre-change output. Differences should be formatting only — no changed price, link,
      ordering, or emphasis. This is the check that proves it was a move.
- [ ] 6.4 Confirm no plan class name is declared outside the library, and no plan markup outside
      it: grep for `plan__` in both apps.
- [ ] 6.5 Confirm the rule inventory: every presentation rule asserted before this change is
      asserted after it, in exactly one place. List them and where they now live.
- [ ] 6.6 **Needs a person.** Open both surfaces side by side. The components are shared now, so
      any remaining visual difference is a deliberate decision or a bug — decide which each one
      is. No assertion can tell you whether the two pages look like one product.
