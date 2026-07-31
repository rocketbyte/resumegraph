## Context

`payments-checkout` (#25) made the product purchasable. It put the purchase where the account
already lived: an inline "Change plan" panel inside `BillingSection`, itself inside the Preferences
route. That was the right place to *finish* a purchase and the wrong place to *start* one.

Three concrete facts about the current code shape this design:

1. **`AppRoot` is an auth gate above the router.** `apps/web/src/app/AppRoot.tsx` renders
   `<AuthPage />` when signed out and `<BrowserRouter><AppShell/></BrowserRouter>` when signed in.
   The router does not exist while signed out, so nothing today reads the URL before authentication
   — but the browser's URL is untouched by the gate, so it is still there afterwards.
2. **The shell owns `usage`.** `AppShell` holds `usage`, `purchases`, and the three billing
   callbacks (`startCheckout`, `confirmCheckout`, `cancelSubscription`), because the plan chip,
   the quota bar, and the plan card all read the same state. Any new selection surface has to be
   fed from there, not fetch its own.
3. **The marketing page is built, not served.** `apps/marketing/src/render.ts` runs at build time
   inside `vite.config.mts`, takes the catalog as an *argument* (a static import would break Nx's
   graph computation), and emits HTML strings. It has no session and no script.

The reference design supplied for the cards shows two tiers side by side, each with a name, a
one-line tagline, a large price, an icon-marked inclusion list, and a full-width action, with the
right-hand card carrying a "Most popular" flag, star icons instead of checks, and a filled button.
Its inclusion copy names four capabilities the product does not have. The layout is the reference;
the copy is not (see Decision 6).

## Goals / Non-Goals

**Goals**

- One plan-selection surface, reachable by URL, shared by every entry point.
- A marketing CTA that carries the visitor's choice all the way through sign-in to approval.
- Ordering and emphasis that come from the catalog, so no surface can rank plans differently.
- Plan cards that say who a plan is for, not just what it costs.

**Non-Goals**

- Changing prices, allowances, entitlements, or the provider contract.
- Starting a checkout from the marketing site.
- Adding features to differentiate tiers (see the proposal's Non-goals).

## Decisions

### 1. The modal is a route, not a piece of component state

`/plans` renders the shell's current section **plus** the modal on top of it; closing the modal
navigates back. `?plan=<id>` / `?pack=<id>` names a single entry.

*Why:* the requirement is that a plan be "selectable from the URL", and everything else follows
from making the URL the source of truth rather than a mirror of it. A `useState<boolean>` modal
with a URL-syncing `useEffect` has two states that can disagree; a route has one. It also gets the
back button, deep links, and the marketing hand-off for free rather than as three separate
features.

*Alternative rejected:* a `?upgrade=1` query flag on whatever route the user is on. It makes the
modal a modifier of five routes instead of a destination, and "which route was I on when I opened
this" becomes state the link cannot carry.

*Alternative rejected:* a full `/plans` **page**. The user asked for a modal, and a modal is right
here for a reason worth recording: choosing a plan is an interruption of what you were doing, not a
place you go. Rendering it over the current section preserves that context. The route still makes
it addressable, so nothing is given up.

### 2. The auth gate hands off a pending destination

`AppRoot` captures `window.location.pathname + search` **once**, before authentication resolves,
and passes it to `AppShell` as an initial destination the shell navigates to on mount.

*Why:* the router mounts only after sign-in, so it cannot itself remember where the visitor was
going. Reading `window.location` in the gate is the only place the information still exists.
Capturing it once, in a ref, matters: Firebase's `onAuthChange` can fire more than once, and a
re-read after any in-app navigation would send the user back to `/plans` a second time.

*Alternative rejected:* persisting the intent to `sessionStorage` in `AuthPage`. It survives an
external redirect (which Google sign-in via `signInWithPopup` does not need) at the cost of state
that outlives the tab's navigation and can resurface at a confusing moment. The URL already holds
the intent and is never lost — the gate does not navigate.

*Consequence made explicit:* Firebase Auth persistence is per-origin, and the marketing site is a
different origin, so a visitor arriving from `resumegraph.io` may already be signed in at
`app.resumegraph.io`. Both paths — already signed in, and signing in on arrival — must reach the
same place. The design has one code path for this: the shell navigates to the pending destination
on mount, whether that mount happened immediately or after a sign-in.

### 3. The intent is parsed in `libs/core`, not in the component

A framework-free `parseCheckoutIntent(params)` in `plans.ts` turns `{plan?, pack?}` into a
validated `CheckoutIntent | null` using the existing `PlanIdSchema` / `PackIdSchema`.

*Why:* the query string is untrusted input that selects something the product will charge for. It
belongs where the catalog's other invariants live, next to `isPurchasablePlan`, and where it can be
unit-tested without a DOM. Unknown ids, both parameters at once, and a non-purchasable plan
(`free`) all resolve to "no intent" — the modal then opens with nothing selected, which is a
perfectly good outcome and not an error to report.

### 4. Auto-checkout is guarded, and the guard is the design

An intent auto-starts checkout only when **all** of: the entry is purchasable; the caller does not
already hold it (`usage.plan !== id`, packs always pass); usage has loaded; and it has not already
fired this mount (a ref, as in `BillingReturn`).

*Why:* "directly to pay" is what makes the marketing promise real, and it is also the one behavior
here that moves someone toward a charge without a click. Requiring loaded usage is what keeps it
from upgrading a Pro subscriber to Pro. The one-shot ref is what keeps React's StrictMode double
mount from opening two approval flows. Nothing is charged at the destination — PayPal's approval
screen is a decision point, not a receipt — which is what makes the automatic step acceptable at
all.

*Alternative rejected:* preselect and require a click. Safer, and it re-asks a question the visitor
answered on the pricing page — the exact failure this change exists to remove.

### 5. Ordering and emphasis are catalog data

`orderedPlans()` and `orderedPacks()` return entries sorted by `price_cents` ascending; each plan
gains `tagline: string` and `featured: boolean`.

*Why:* today the marketing grid renders `Object.entries(PLANS)` and `BillingSection` renders
`Object.keys(PLANS)` — both are insertion order, which happens to be ascending and is not required
to stay that way. A plan inserted in the wrong place would silently reorder two surfaces. Sorting
by the price that is already in the catalog makes the ordering a property of the data.
`featured` replaces `render.ts`'s hardcoded `id === 'pro'`, which is the same class of bug: an
emphasis decision living in one renderer.

*Note on `PLAN_LIMITS` precedent:* the catalog already keeps a projection (`PLAN_LIMITS`) beside
the source rather than a second definition. `orderedPlans()` follows that pattern — it is derived
on read, so it cannot drift.

### 6. Advertised copy stays honest, tagline included

`tagline` is positioning ("Perfect for focused job seekers"), not capability. `includes` continues
to name only shipping capabilities, and the existing test asserting that a granted-but-unbuilt
entitlement is absent from `includes` stays as-is.

*Why:* the reference design differentiates Starter from Pro with PDF/DOCX export, "Advanced
Interview Logic", a cover-letter suite, and beta access. Three of those do not exist; the fourth
(cover letters) exists on every tier including Free. A product whose central claim is that it never
invents experience cannot invent its own feature list — and the person most damaged by that copy is
the one who pays $50 for it. The tiers therefore differ by allowance, which is true, stated
plainly, and already enforced by the meter.

*What this costs:* the Pro card is less persuasive than the mock. That is the honest state of the
product, and the fix is to build the features, not to write them.

### 7. `BillingSection` keeps the plan card; the options move out

Settings keeps the current-plan card, the quota bar, the credits line, cancellation, and purchase
history. Its "Change plan" list becomes a single button that navigates to `/plans`.

*Why:* the current plan is account state and belongs on the account screen. The catalog is
commercial content and belongs in one place shared with the marketing site. Splitting on that line
means there is exactly one plan-card component to keep aligned with the design, instead of two
lists that already look different from each other today.

### 8. The card component is shared by shape, not by code

`apps/web` renders a React `PlanCard`; `apps/marketing` renders an HTML string in `render.ts`. Both
read the same catalog fields and the same class names.

*Why:* the marketing renderer runs at build time in a Vite config and cannot import React — that
constraint is documented in `render.ts` and is not worth fighting for one card. Sharing the
**data** (which is what can drift) and the **class names** (so the two look alike) captures the
value; sharing the JSX would require a rendering runtime the marketing site deliberately does not
have.

## Risks / Trade-offs

- **A stale or hand-edited plan link auto-starts the wrong checkout** → the intent can only name a
  catalog id, is validated against the catalog, and is refused for a plan already held. The worst
  case is an approval screen for a real plan the user must still approve.
- **The marketing site and app are different origins, so the visitor may or may not already be
  signed in** → one code path (Decision 2) covers both; the shell's mount-time navigation does not
  care which happened.
- **Two card renderers can diverge visually** → shared class names and catalog fields; a test on
  each side asserts the tagline and price come from the catalog, so copy drift fails a test rather
  than shipping.
- **The modal renders over a section that is still loading** → the modal reads `usage` from the
  shell and gates auto-checkout on it being present, so "not loaded yet" is a wait, not a wrong
  decision.
- **Someone later adds a feature bullet from the mock** → the existing `plans.spec.ts` honesty test
  is extended to cover `tagline` (positioning only, no capability claim), keeping the rule enforced
  rather than remembered.

## Migration Plan

Pure additive front-end change; no data migration, no endpoint change, no provider change.

1. `libs/core` first (ordering, `tagline`/`featured`, `parseCheckoutIntent`) — additive, so every
   existing reader compiles unchanged.
2. `apps/web`: `PlanCard` + `PlanDialog`, the `/plans` route, the gate hand-off, `BillingSection`
   reduction.
3. `apps/marketing`: entry-URL builder + CTA hrefs + tagline in the card.
4. Deploy is the ordinary one (`nx build web`, `nx build marketing`, `firebase deploy`). Marketing
   and app deploy independently; a marketing build that ships plan links before the app has the
   `/plans` route degrades to the shell's existing unknown-path redirect (Documents) — the pre-change
   behavior, not a broken page. Deploying the app first avoids even that.

**Rollback:** revert the commit. Nothing persisted changed, so there is no state to unwind.

## Open Questions

None blocking. Two things are deliberately deferred rather than unresolved:

- **Whether the plan modal should also be reachable from a quota-exhausted run.** It is the obvious
  next entry point, and it is `usage-metering`'s call to make, not this change's — the surface it
  would open already exists after this change.
- **Annual billing.** It would change the card's price line (two cadences per plan) and the
  catalog's shape. Out of scope; nothing here forecloses it.
