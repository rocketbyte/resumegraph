## 1. Catalog: ordering, positioning copy, and intent parsing (`libs/core`)

- [ ] 1.1 `libs/core` — add `tagline: string` and `featured: boolean` to each plan in `PLANS`
      (`src/lib/plans.ts`). Taglines state positioning only, name no capability, and never repeat an
      allowance already in `includes`. Exactly one plan carries `featured: true` (`pro`).
- [ ] 1.2 `libs/core` — add `orderedPlans()` and `orderedPacks()`: entries sorted by `price_cents`
      ascending, each returned with its id. Derived on read (the `PLAN_LIMITS` precedent), not a
      second declaration.
- [ ] 1.3 `libs/core` — add `parseCheckoutIntent(params: { plan?: string; pack?: string })` →
      `CheckoutItem | null`, validating against `PlanIdSchema` / `PackIdSchema` and
      `isPurchasablePlan`. Both parameters present → `null`. Unknown id → `null`. `free` → `null`.
      Returns the existing `CheckoutItem` shape; no new type reaches the API.
- [ ] 1.4 `libs/core` — export the additions from `src/index.ts`.
- [ ] 1.5 `libs/core` — extend `src/lib/plans.spec.ts`: ordering is ascending and total (every
      catalog entry, once); ordering is independent of declaration order; exactly one featured plan;
      every plan has a non-empty tagline; **the honesty test extends to taglines** — no tagline names
      a capability that is absent from that plan's `includes`.
- [ ] 1.6 `libs/core` — spec the intent parser: each valid plan, each valid pack, unknown id, both
      params, `free`, empty params. Assert the result carries only a catalog id (no amount, uid, or
      provider reference).

## 2. The plan surface (`apps/web`)

- [ ] 2.1 `apps/web` — `src/features/plans/PlanCard.tsx`: name, tagline, large price + cadence,
      icon-marked `includes` list, full-width action. Featured variant carries the "Most popular"
      flag, the star icon marker, and the filled action; the rest render outlined. Pure
      presentation — takes the entry, `current`, `busy`, and `onChoose`.
- [ ] 2.2 `apps/web` — `src/features/plans/plans.css`: card grid, featured emphasis, flag,
      price scale. Existing `libs/ui-tokens` values only; introduce no new token. Class names match
      the marketing renderer's (`plan`, `plan--featured`, `plan__name`, `plan__tagline`,
      `plan__price`, `plan__amount`, `plan__cadence`, `plan__includes`, `plan__flag`).
- [ ] 2.3 `apps/web` — `src/features/plans/PlanDialog.tsx`: renders `orderedPlans()` then
      `orderedPacks()` inside the existing `ui/Dialog`. Marks the caller's plan current and
      non-purchasable, distinguishes recurring from one-time, and is dismissible with nothing
      bought. Takes `usage`, `intent`, `onCheckout`, `onClose`.
- [ ] 2.4 `apps/web` — auto-checkout inside `PlanDialog`: fires only when the intent is purchasable,
      `usage` has loaded, the caller does not already hold the entry, and it has not fired this
      mount (a ref, as in `BillingReturn`). A failed start leaves the dialog usable and says nothing
      was charged.
- [ ] 2.5 `apps/web` — tests for `PlanDialog`: cheapest-first order; featured emphasis; current plan
      not purchasable; a named plan auto-starts checkout exactly once; a plan already held does not;
      an unknown/`free`/absent intent opens with nothing selected and no error; auto-checkout waits
      while `usage` is null; a failing `onCheckout` shows the nothing-was-charged message.

## 3. Routing and the auth hand-off (`apps/web`)

- [ ] 3.1 `apps/web` — add the `/plans` route in `src/shell/AppShell.tsx`, rendering the section
      beneath (Documents) plus `PlanDialog` over it, wired to the shell's existing `usage` and
      `startCheckout`. Closing navigates back.
- [ ] 3.2 `apps/web` — parse the intent from the location's query with `parseCheckoutIntent` and
      pass it to the dialog.
- [ ] 3.3 `apps/web` — `src/app/AppRoot.tsx`: capture `window.location.pathname + search` **once**
      into a ref before auth resolves, and pass it to `AppShell` as an initial destination.
- [ ] 3.4 `apps/web` — `AppShell` navigates to that destination on mount (once), so an
      already-signed-in arrival and a sign-in-on-arrival take the same path. Guard against
      re-applying it when auth state is re-reported.
- [ ] 3.5 `apps/web` — tests: the destination survives a signed-out → signed-in transition; an
      already-authenticated arrival lands on the same destination; navigating away and re-reporting
      auth does not send the user back; an unknown path still redirects to Documents.

## 4. Account screen reduction (`apps/web`)

- [ ] 4.1 `apps/web` — `src/routes/BillingSection.tsx`: delete the inline "Change plan" and
      "One-off" lists; replace with a single control that navigates to `/plans`. Keep the current
      plan card, quota bar, credits line, renewal/wind-down, cancel + its confirmation, and purchase
      history unchanged.
- [ ] 4.2 `apps/web` — show the current plan's tagline on the plan card, from the catalog.
- [ ] 4.3 `apps/web` — `src/shell/PlanChip.tsx`: make the chip a link to `/plans` so the sidebar is
      a second entry point to the same surface.
- [ ] 4.4 `apps/web` — update `Preferences.spec.tsx` / any `BillingSection` assertions: the account
      screen presents no catalog list of its own, and the change-plan control opens the surface.

## 5. Marketing call-to-action deep links (`apps/marketing`)

- [ ] 5.1 `apps/marketing` — `src/app-url.ts`: add `planUrl(appUrl, id)` / `packUrl(appUrl, id)`
      building `<appUrl>/plans?plan=<id>` and `<appUrl>/plans?pack=<id>`. Keep the existing
      empty-string fallback behavior of `resolveAppUrl`; encode the id.
- [ ] 5.2 `apps/marketing` — `src/render.ts`: `planCard`/`packCard` take the per-entry href; iterate
      `orderedPlans()` / `orderedPacks()` instead of `Object.entries`; drop the hardcoded
      `id === 'pro'` in favor of the catalog's `featured`; render the tagline under the name.
- [ ] 5.3 `apps/marketing` — `src/site.css`: tagline styling and the card treatment aligned with the
      web card (same class names, existing tokens).
- [ ] 5.4 `apps/marketing` — extend `src/render.spec.ts` / `app-url.spec.ts`: each card's CTA
      addresses its own entry; the destination carries no parameter beyond the catalog id; ordering
      is the catalog's; changing which plan is featured moves the emphasis with no code edit; the
      free plan's CTA still leads into the app.

## 6. Verification

- [ ] 6.1 Run `pnpm nx run-many -t test lint typecheck -p core web marketing` and fix fallout —
      `PlanDetails` gained fields, so exhaustive object literals in existing tests may need them.
- [ ] 6.2 Build both surfaces (`pnpm nx build web`, `pnpm nx build marketing`) and confirm the
      generated pricing HTML contains per-entry hrefs and the catalog's order.
- [ ] 6.3 Walk the funnel locally: marketing pricing → "Start on Pro" → app sign-in → lands on
      `/plans?plan=pro` → approval flow starts once. Repeat already-signed-in, and repeat for the
      plan already held (must not re-purchase).
- [ ] 6.4 Confirm the deploy order note in `design.md` still holds (app before marketing) and that
      `openspec validate web-plan-selector --strict` passes.
