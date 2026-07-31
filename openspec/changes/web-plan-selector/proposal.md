## Why

The product can be bought, but only by someone who already found their way in: the plan options
are an inline panel two levels inside Settings, and every pricing call to action on the marketing
site points at the app's bare root. A visitor who read the pricing table, decided on Pro, and
clicked "Start on Pro" lands on a sign-in screen and — after signing in — on the Documents list,
with no memory that they chose anything. The decision they already made is thrown away, and they
have to find Settings, scroll to a sub-panel, and make it again.

The plan cards themselves also cannot be linked to, compared, or reasoned about: they render in
whatever order the catalog object happens to declare, and each says only a name, a price, and a
run count — nothing about who the plan is for or what distinguishes it from the one below.

## What Changes

- **Plan selection becomes a modal with its own address.** The plan options move out of the
  Settings sub-panel into a dialog that is opened by a route (`/plans`), so it can be linked to,
  shared, bookmarked, and returned to with the browser's back button. Settings, the sidebar plan
  chip, and any future upgrade prompt all open the same one surface.
- **A single plan is addressable.** `/plans?plan=<id>` and `/plans?pack=<id>` select an entry
  directly. An intent naming a purchasable entry the caller does not already hold proceeds to the
  provider's approval flow without a second click — this is the marketing site's promise
  ("Start on Pro") kept literally.
- **The intent survives sign-in.** A signed-out visitor arriving at a plan URL sees the sign-in
  experience and, on success, lands on the plan they chose rather than the app's default section.
  Nothing about the URL is trusted beyond selecting a catalog entry.
- **Marketing CTAs carry the chosen entry.** Each plan and pack card on the commercial page links
  to that entry's app URL instead of the app root. The page still starts no checkout — it holds no
  session — it only stops discarding the visitor's choice.
- **The catalog is ordered and says more.** Plans are exposed in a **cheapest-to-most-expensive**
  order derived from price, not from object key order, and each plan gains a one-line `tagline`
  (who it is for) and an explicit `featured` flag, as data. Every surface — modal, Settings, and
  the marketing grid — reads the same ordering and the same copy.
- **The cards are rebuilt to the reference design**: name, tagline, large price with cadence,
  an icon-marked inclusion list, and a full-width action, with the featured plan carrying a
  "Most popular" flag and a filled action against the others' outlined one.

Inclusion copy stays governed by the existing rule that `includes` names only capabilities that
ship today. The reference design's bullets name four that do not exist (PDF/DOCX export, advanced
interview logic, a cover-letter suite tier, beta access); the layout is adopted, that copy is not.
See Non-goals.

## Non-goals

- **No new pricing.** Prices, allowances, credits, and the free/starter/pro/single shape are
  unchanged. This change moves and describes the catalog; it does not re-price it.
- **No new entitlements or features.** Nothing gains a capability, and no plan advertises one it
  does not have. Differentiating Starter from Pro by feature (rather than by allowance) requires
  those features to exist first — that is `template-gallery-export`'s work, not this change's.
- **No change to the payment provider, the `PaymentPort` contract, or any billing endpoint.**
  Checkout, confirm, cancel, and the webhook are untouched; only what initiates a checkout moves.
- **No purchase from the marketing site.** It holds no session and will not start a checkout.
- **No new plan tier and no annual cadence.**

## Capabilities

### New Capabilities

None. Plan presentation and purchase already have owners (`billing-plans`, `user-preferences`,
`app-shell`, `marketing-site`); this change alters them rather than introducing a fifth owner of
the same behavior.

### Modified Capabilities

- `billing-plans`: the catalog SHALL expose a price-ascending order and per-plan positioning
  copy (tagline, featured flag) as data, so no surface decides ordering or emphasis for itself.
- `app-shell`: plan selection SHALL be an addressable route rendering a modal, with a query
  parameter selecting one entry; and the auth gate SHALL preserve the requested destination
  across sign-in instead of landing every new session on the default section.
- `user-preferences`: the account screen's plan options SHALL open the shared plan modal rather
  than presenting a second, differently-shaped inline list.
- `marketing-site`: each pricing card's call to action SHALL address the entry it advertises.

## Impact

**Code**

- `libs/core/src/lib/plans.ts` — `tagline` + `featured` per plan, `orderedPlans()` /
  `orderedPacks()` price-ascending projections, and a `CheckoutIntent` parser that turns query
  parameters into a validated catalog selection (framework-free, Zod).
- `apps/web` — new `features/plans/` (the modal + card), a `/plans` route in `shell/AppShell.tsx`,
  a pending-destination handoff in `app/AppRoot.tsx` (the auth gate), `routes/BillingSection.tsx`
  reduced to the plan card + history with its inline options replaced by a button that opens the
  modal, and `shell/PlanChip.tsx` linking to it.
- `apps/marketing` — `src/render.ts` plan/pack CTA hrefs, and `src/app-url.ts` gains the
  entry-URL builder. Tagline rendered in the card.
- CSS: plan card styling in `libs/ui-tokens` consumers (`apps/web` plan styles, `apps/marketing`
  `site.css`) using existing tokens; no new token is introduced.

**Contracts and data**

- No API endpoint, request, or response shape changes. No Firestore collection, document shape, or
  index changes. No new dependency.
- `PlanDetails` gains two optional-to-consumers fields; existing readers compile unchanged.

**Cost**

- **Zero LLM spend change.** No prompt, node, model call, or model-output field is touched. What
  changes is who is able to pay, not what is spent.

**PII**

- None added. The catalog is public commercial data. The plan intent travels in a URL and names
  only a catalog id — never a uid, an email, an amount, or a provider reference — so a shared or
  logged plan link discloses nothing about the person who followed it. Purchases continue to be
  approved on the provider's domain; the app still never sees payment data.

**Risk**

- An auto-started checkout is the one behavior here that spends someone's money on arrival. It is
  therefore bounded: it fires only for a *purchasable* entry the caller does not already hold, only
  once per arrival, and it lands on the provider's approval screen — where nothing is charged until
  the buyer approves — never on a completed charge.
