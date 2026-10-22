# plans-pricing-page — design

## Context

Two references shaped this: `resume.io`'s account screen (where the request
started) and Enhancv's pricing page (the soft, rounded, two-card layout with
term tabs on the paid card). What is adopted is the **shape of the decision** —
one free card, one paid card, the term chosen inside the paid card. What is not
adopted is its framing of the free tier as a 7-day trial, which is a different
product.

The numbers, fixed by decision before this was written:

| Term      | Per month | Billed              | vs. paying monthly     |
| --------- | --------- | ------------------- | ---------------------- |
| Monthly   | $29.95    | $29.95 / month      | —                      |
| Quarterly | $22.95    | $68.85 / 3 months   | saves $21.00 (23.37%)  |
| Annual    | $20.95    | $251.40 / 12 months | saves $108.00 (30.05%) |
| On demand | —         | $0.39 × quantity    | not a subscription     |

Every figure in the right-hand column is **computed**, never typed. See
decision 4.

## Part 1 — Marketing strategy

### M1. Two cards, because a third one costs conversions

Three tiers that differ only by allowance make the buyer do arithmetic before
they can choose, and the usual outcome of that arithmetic is a closed tab. Two
cards ask one question — _free, or paid?_ — and the paid card then asks a
smaller one: _for how long?_ Retiring Starter is not a simplification of the
catalog for its own sake; it removes a decision that was never load-bearing.

**Free is not a lead magnet here, it is the proof.** The product's whole claim
is that it does not invent experience. That claim is unverifiable from a landing
page and obvious after one tailored resume. So the free card's job is to get
somebody to the output, and its inclusions are written to say "you can actually
evaluate this", not "you are missing out".

### M2. Per-month framing, with the billed amount beside it — always both

Quoting $20.95/mo for a plan that charges $251.40 today is the most common
pricing-page deception, and it works right up until the bank notification. Both
numbers appear together, at a size difference that does not hide one of them.
The saving is stated in **money as well as percent**, because "$108" is
concrete and "30%" is a feeling.

### M3. The default tab is Quarterly, and the reason is stated

The middle term is pre-selected. That is a real nudge and worth being honest
about internally: it is the term with the best ratio of commitment to saving,
and it is where a buyer who does not want to think should land. What makes it
defensible rather than manipulative is that the other two tabs are equally
reachable, equally styled, and equally priced-in-full on their face — no term
is hidden behind an extra click, and none is styled as the wrong answer.

### M4. The on-demand tab is the objection handler

"I only need one resume" is the single largest reason a job seeker bounces off a
subscription. Today that person meets a $2.00 pack buried in a modal. Giving
them a slider does three things: it converts a segment that was leaving, it
lets them state their own volume rather than pick from tiers we guessed at, and
— because the total is always on screen — it anchors Pro. Fifty resumes on
demand is $19.50; a hundred is $39.00 against Pro's $29.95. **The anchor works
in Pro's favour only above ~77 resumes a month, and below it the honest answer
is that on demand is cheaper.**

### M5. Say which is cheaper, including when it is not Pro

When the slider crosses the break-even the page tells the buyer that Pro would
cost less for that volume. This is the decision most likely to be argued with,
so: a buyer who works out for themselves that they overpaid does not just churn,
they stop believing the rest of the page — and this product's central promise is
that it does not tell you things that are not true about your own history. A
pricing page that quietly takes the larger number is the same failure in a
different place. It also converts: the message appears exactly when someone has
demonstrated high intent and high volume, which is the best possible moment to
offer them a subscription.

### M6. Honesty rules inherited, not re-litigated

`billing-plans` already forbids advertising a capability that does not ship, and
forbids "unlimited" while a cap is enforced. Those rules are why the Pro card
lists a number of resumes rather than a feature list of things we might build.
The savings badge is bound by the same principle: it is an arithmetic claim, so
it is computed.

### M7. The page has an address

A modal cannot be linked from an ad, shared in a Slack thread, cited in a
comparison article, or read by a crawler. `marketing-site` is already static and
crawlable and deep-links into the app; making the destination a real page is
what completes that path rather than dumping arrivals into a dialog.

## Part 2 — Engineering strategy

### E1. The term is catalog data, not a plan id

**Decision.** `PLANS.pro` gains a `terms` map — `monthly`, `quarterly`,
`annual` — each with a per-month price and a billing interval. It does **not**
become three plan ids (`pro_monthly`, `pro_quarterly`, …).

**Why.** The plan is what the meter enforces; the term is how it is paid for.
They change for different reasons and are read by different code. Splitting Pro
into three ids would triple the surface every consumer of `PlanId` has to handle
— `PLAN_LIMITS`, `planLimit`, `planSourceAdditions`, the enforced-plan
derivation in `usage-metering`, `SubscriptionStore.plan` — to express a fact
none of them care about. Worse, it would make "is this the plan I hold?" a
question with three answers, which is exactly the bug class that produces
"upgrade" buttons offering a plan you already have.

**Consequence.** `Subscription` carries `plan` **and** `term`. The meter reads
`plan` and is unchanged. Records written before this change have no term and
read as monthly, which is what they are — no migration.

### E2. Savings are derived, and the derivation is the tested thing

**Decision.** `libs/core` exposes a pure function from a term to `{ billed,
saved, saved_percent }`, computed against the monthly term's price over the same
span. No surface computes its own, and no number is stored.

**Why.** "SAVE 41.03%" in the reference is a typed string. The first price
change makes it false, on a page whose entire job is to be trusted about money,
and nothing fails when it does. Deriving it means a price change cannot produce
a wrong claim, and the test asserts the arithmetic rather than the rendering.

### E3. Sellable and enforceable are different questions

**Decision.** The catalog marks Starter `sellable: false`. `isPurchasablePlan`
answers **sellable**. `planLimit` / `planSourceAdditions` / `PLAN_LIMITS` keep
answering for every plan in the catalog, retired or not.

**Why.** This is where grandfathering goes wrong. The tempting move is to delete
Starter from `PLANS`, and the result is that `planLimit('starter')` stops
resolving for people who are still paying for it — they silently fall to the
free allowance while their subscription renews. The plan has to remain a
first-class, fully enforceable entry that simply cannot be bought. A test holds
this: a retired plan is absent from what the page offers **and** still resolves
a limit.

**Consequence for the page.** The two cards are what the catalog says is
sellable, not a hardcoded pair. If Starter were ever un-retired the page would
show three cards without an edit.

### E4. Credits are a unit price and a quantity, not a pack

**Decision.** `PACKS` — a table of fixed bundles — is replaced by a single
`CREDITS` entry: `unit_price_cents: 39`, `min_quantity`, `max_quantity`, and
what one credit grants. A credit purchase is `{ kind: 'credits', quantity: n }`.

**Why.** A slider does not select from a table; it names a number. Keeping a
pack table and mapping slider positions onto it would mean inventing bundle
entries for values a buyer can already express directly, and the two would drift.
One price and one quantity is the smaller model, and it is the one the UI
actually needs.

**Validation is the point.** The quantity arrives from a URL and a drag handle,
both untrusted. `libs/core` clamps and refuses: below the minimum, above the
maximum, fractional, or non-numeric is **no selection**, never a defaulted one.
The server recomputes the amount from `unit_price_cents × quantity` and never
trusts a total sent by the client — a total in a request body is a discount
waiting to be typed by hand.

### E5. `min_quantity` exists because of processing fees, and lives in the catalog

**Decision.** `min_quantity: 10` ($3.90).

**Why.** A provider takes roughly $0.49 plus a percentage per transaction. At
one credit the product pays to make the sale; at ten it keeps most of it. Making
this a catalog constant rather than a UI floor means the marketing page, the app
page, the intent parser and the server all enforce the same number, and moving
it is a one-line change with a test attached. **This is an assumption**, not a
recorded decision — see the proposal's Risk section.

### E6. The address selects; it does not buy

**Decision.** `/plans?plan=pro&term=quarterly` opens the page with that card and
tab selected. `/plans?credits=50` opens the on-demand tab with the slider at 50.
Neither starts a checkout.

**Why.** The current auto-start exists to serve one flow — a visitor who chose
on the marketing page, was sent to sign in, and should not be asked twice. That
flow is real, and a page preserves it better than the modal did: the selection
survives, is visible, and takes one press to complete. What is given up is a
redirect to a payment provider triggered by a URL, which is not a thing a link
should be able to do to someone.

**Consequence.** `app-shell`'s "a plan named in the address is selected and
pursued" requirement is **removed**, not modified — the pursuing is the part
being deleted. Its selection half moves to `plan-selection`.

### E7. Provider mapping is per plan-and-term

**Decision.** The PayPal adapter's configuration maps `(plan, term)` → provider
plan id. The catalog still holds no provider identifier.

**Why.** `payments` already requires that provider ids are runtime configuration
and that plans are provisioned by an explicit command. Three terms means three
provider plans for Pro, which is a configuration and provisioning change, not a
catalog one. The provisioning command's price check — which refuses a checkout
when the provider's price differs from the catalog — must now compare against
the **term's billed amount**, or an annual subscription would be validated
against a monthly price and always mismatch.

### E8. The page is a route; the modal is deleted, not disabled

**Decision.** `PlanDialog.tsx` is removed. `/plans` renders `Plans.tsx` as a
normal routed screen inside the shell.

**Why.** Leaving the modal behind a flag would mean two surfaces presenting one
catalog, which is the precise thing #26 existed to prevent. The reason #26
mandated a modal was single-sourcing, and that reason is fully served by a single
page; only the presentation changes.

**What is preserved from #26:** one surface, catalog-driven order and emphasis,
current plan marked and not purchasable, and no second list of the catalog
anywhere in the app.

## Risks

- **Break-even messaging is arithmetic on two different billing models.** Pro is
  a recurring monthly allowance; credits never expire. "Cheaper" is only well
  defined per month at a stated volume, and the copy has to say so rather than
  imply a lifetime comparison.
- **A slider is a poor input for a precise number.** It needs a paired numeric
  field, keyboard stepping, and an accessible value — otherwise the only people
  who can buy 47 credits are those with a steady hand and a mouse.
- **Retiring a plan is invisible in tests that only read the page.** The
  grandfathering test has to assert on the meter, not on the card list.
- **Two surfaces still render this catalog.** The marketing renderer and the app
  page duplicate markup by an existing, deliberate decision. Term tabs and a
  live calculator are interactive, and the static page cannot have the
  calculator — so the marketing card must degrade to stating the unit price and
  linking to the page, not attempt a non-functional slider.
