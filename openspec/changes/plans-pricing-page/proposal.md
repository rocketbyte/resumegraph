# plans-pricing-page

## Why

Plan selection is a **modal**. `app-shell` (#26) requires that, and the reason was
sound at the time: the account screen and the plan modal had drifted into two
differently-shaped lists of the same catalog, and collapsing them into one
surface fixed it.

One surface was the right call. A **modal** was not, and three things have made
that clear:

- **A modal cannot be linked, shared, or indexed.** It is the page where money
  is decided, and it has no address a person can send to a colleague, no page a
  search engine can read, and nothing an ad can point at. The marketing site
  already deep-links to `/plans?plan=pro` — into a dialog that opens over
  whatever happened to be behind it.
- **A modal is sized for a choice, and this is no longer one choice.** Pricing
  now has to carry a billing term, a savings comparison, and a quantity the
  buyer sets themselves. That does not fit a dialog, and cramming it in is how a
  pricing page becomes something people close.
- **A modal that auto-starts a checkout on arrival** is what `?plan=` does
  today. For a visitor who chose on the pricing page and then signed in, that is
  right. For anyone else it is a redirect to a payment provider they did not ask
  for.

Alongside that, the catalog itself no longer matches how the product is sold:
three tiers that differ only by allowance, one billing term, and a single
$2.00 one-off. The decision has been made to sell **two** cards — Free and Pro —
with the term chosen on the Pro card, and to let a buyer who does not want a
subscription buy exactly the number of resumes they need.

## What Changes

- **Plan selection becomes a real page at `/plans`**, not a modal. It has an
  address, it can be linked and shared, and closing it is navigation rather than
  dismissal.

- **Two cards: Free and Pro.** Free is presented as what the product does for
  nothing; Pro is the single paid decision. **Starter is retired**: it can no
  longer be bought, and everyone who holds it keeps it, at their price and
  allowance, until they choose otherwise.

- **The Pro card carries the billing term as tabs** — Monthly $29.95/mo,
  Quarterly $22.95/mo, Annual $20.95/mo — each stating both the per-month price
  **and** the amount actually billed, with the saving against paying monthly
  **computed from the catalog**, never typed.

- **A fourth tab, On demand**, for a buyer who does not want a subscription: a
  slider for how many resumes they need, at **$0.39 each**, showing the total
  they will pay and the credits it grants. Credits include the cover letter, are
  spent only after any monthly allowance, and never expire — unchanged.

- **The calculator tells the truth about which is cheaper.** Above roughly 77
  resumes a month, Pro costs less than the same volume bought on demand. When
  the slider crosses that line the page says so, rather than quietly taking the
  larger payment.

- **The `$2.00` single-resume pack retires.** One credit has one price: $0.39.

- **The marketing site renders the same two cards from the same catalog**, so a
  visitor and a signed-in user cannot be shown different prices.

- **The address no longer starts a checkout by itself.** `/plans?plan=pro`
  selects and highlights; the buyer presses the button.

## Non-goals

- **No change to what a plan enforces.** Pro's monthly allowance is the same
  whichever term is bought — a longer term is cheaper per month, not bigger.
  `usage-metering`'s monthly period is untouched.

- **No trial.** The reference design sells its free tier as "valid for 7 days".
  Ours is an ongoing free allowance and stays one; converting it to a trial is a
  product decision nobody has made.

- **No new payment provider and no card handling.** Checkout still leaves for
  the provider's approval flow, and the product still never sees an instrument.

- **No "unlimited" anywhere.** A cap is enforced, so the page states the cap.

- **No countdown timers, fake scarcity, or a saving that is not arithmetic.**

- **No migration of existing Starter subscribers.** They are grandfathered, not
  moved. Nobody's charge changes because of this.

## Capabilities

### Added Capabilities

- `plan-selection`: a linkable page presenting the catalog for a decision — the
  two cards, the Pro card's billing terms with derived savings, the on-demand
  quantity calculator, and the honesty rules that bind all of it. **This
  capability takes ownership of plan selection from `app-shell`**, which
  previously held it as a modal; see the `REMOVED` deltas there.

### Modified Capabilities

- `app-shell`: plan selection is **removed** from the shell's ownership. The
  shell routes to `/plans` and no longer owns a modal, an emphasis rule, or the
  behavior of a plan named in the address.

- `billing-plans`: the catalog gains **billing terms** with per-term pricing and
  derived savings; distinguishes a plan that can be **sold** from one that is
  still **enforced** (grandfathering); replaces the fixed pack with a **unit
  credit price** and a purchasable quantity.

- `payments`: a checkout identifies a plan **and its term**; provider plan
  identifiers are configured per plan-and-term; a credit purchase carries a
  quantity.

- `marketing-site`: the pricing section presents the same two cards and the same
  terms from the same catalog, and still starts no checkout.

- `user-preferences`: the account screen's route into plan selection is the page.

## Impact

**Code**

- `libs/core/src/lib/plans.ts` — terms, per-term prices, derived savings, the
  `sellable`/enforced split, the credit unit price. The catalog is the change.
- `libs/core/src/lib/checkout-intent.ts` — an intent gains a term, and a credit
  intent gains a quantity; both still parsed from untrusted input.
- `apps/web/src/routes/Plans.tsx` — **new**, the page.
- `apps/web/src/features/plans/` — `PlanCard` gains the term tabs and the
  on-demand calculator; `PlanDialog` is **deleted**.
- `apps/web/src/shell/AppShell.tsx` — routes `/plans`, drops the modal and the
  auto-checkout effect.
- `apps/web/src/routes/BillingSection.tsx` — the link target.
- `apps/marketing/src/render.ts` — two cards, terms, same catalog.
- `apps/api` — checkout accepts a term and a quantity; the PayPal adapter maps
  plan-and-term to a provider plan id.

**Contracts and data**

- `CheckoutItem` gains a `term` on subscriptions and a `quantity` on credits.
  Both validated in `libs/core`; an unknown term or an out-of-range quantity is
  refused rather than defaulted.
- `Subscription` records the term alongside the plan, so the account screen can
  say what is actually billed and when.
- **No stored-document migration.** Existing subscriptions have no term; they
  read as monthly, which is what they are.

**Cost**

- **Zero LLM spend change** — this is a commerce surface. It does, however,
  change **revenue per resume**, which is the real cost exposure: see Risk.

**PII**

- None added. The page holds no identity beyond the session already present, the
  slider quantity is not personal data, and no amount, quantity, or plan id is
  attached to a span beyond what `payments` already permits. The marketing
  page's call-to-action still carries a catalog entry and nothing else.

**Risk**

- **$0.39 does not clear payment-processing fees at small quantities.** A single
  credit sold for $0.39 nets **negative** — a typical provider takes roughly
  $0.49 plus a percentage per transaction. The catalog therefore declares a
  **minimum purchase quantity**, and this proposal sets it at **10 credits
  ($3.90)** as the smallest amount that clears fees with margin intact. That
  number is one constant in the catalog and is the thing to revisit first if the
  economics change. **Flagging explicitly:** the decision recorded was "one
  price for one credit", and a minimum quantity is the assumption made to keep
  that price viable — say so if you would rather sell single credits at a loss
  as an acquisition cost.
- **On-demand undercuts Pro below ~77 resumes a month.** That is arithmetic, not
  an error, and the page states it. The exposure is a Pro subscriber who does
  the sum and moves to on demand; the mitigation is that Pro is genuinely
  cheaper above that line and the page says which is which.
- **Retiring a plan that people hold is where billing bugs live.** A plan must
  stop being sellable while remaining fully enforceable — if `planLimit` ever
  stops resolving for `starter`, grandfathered subscribers silently drop to the
  free allowance while still paying. This is held by a requirement and a test,
  not by review.
- **A savings badge that is typed becomes a lie on the next price change.** The
  reference design shows "SAVE 41.03%". Every such number here is computed from
  the catalog, and a test asserts the arithmetic.
