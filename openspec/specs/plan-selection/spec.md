# plan-selection Specification

## Purpose

TBD - created by archiving change plans-pricing-page. Update Purpose after archive.

## Requirements

### Requirement: Plan selection is one linkable page

The app SHALL present plan selection as a routed page at its own address, and every entry point
that offers to buy or change a plan SHALL lead to that page. A second, differently-shaped list of
the same catalog SHALL NOT be presented anywhere else in the app.

The page SHALL be reachable directly by its address, SHALL render the same content whether it was
reached by navigation or by a shared link, and leaving it SHALL be navigation rather than dismissal.
Arriving at it SHALL start no checkout and change no entitlement.

#### Scenario: Every entry point leads to the page

- **WHEN** a user chooses to change or buy a plan from any entry point in the app
- **THEN** they arrive at the plan selection page

#### Scenario: The page is reachable by its address alone

- **WHEN** the plan address is opened directly, with no prior navigation
- **THEN** the page renders its full content

#### Scenario: No second catalog exists in the app

- **WHEN** any other screen in the app is rendered
- **THEN** it presents no list of purchasable plans of its own

#### Scenario: Arriving buys nothing

- **WHEN** a user arrives at the page by any route
- **THEN** no checkout is started and their plan is unchanged

### Requirement: The page presents the sellable catalog as two cards

The page SHALL present every plan the catalog has **not retired**, in the catalog's price-ascending
order, and SHALL NOT present a retired plan. Being shown and being purchasable are different
questions: the free plan SHALL be shown as a card even though it is never bought, because a buyer
has to be able to read what they already have in order to judge what they would gain.

The set of cards SHALL be derived from the catalog rather than fixed by the page, so retiring or
restoring a plan changes the page without editing it.

Each card SHALL show its plan's name, price, and what it includes, taken from the catalog. The
plan the catalog marks as featured SHALL be the one the page emphasizes; the page SHALL NOT choose
an emphasis of its own.

The caller's current plan SHALL be identified as current and SHALL NOT be offered for purchase. A
caller holding a **retired** plan SHALL have it identified as their current plan even though it is
not among the cards offered for sale.

#### Scenario: The cards are the plans not retired

- **WHEN** the page renders
- **THEN** it shows a card for each plan the catalog has not retired, in price-ascending order, and
  none for a retired plan

#### Scenario: The free plan is shown but not purchasable

- **WHEN** the page renders
- **THEN** the free plan appears as a card, and it offers no purchase action

#### Scenario: Retiring a plan changes the page without editing it

- **WHEN** a plan is marked retired in the catalog
- **THEN** the page stops offering it, with no change to the page's rendering code

#### Scenario: A grandfathered holder still sees what they hold

- **WHEN** a caller holding a retired plan opens the page
- **THEN** their plan is named as their current plan and is not offered for purchase

#### Scenario: The current plan is not purchasable

- **WHEN** the caller's current plan is among the cards
- **THEN** it is marked as current and offers no purchase action

### Requirement: The paid card carries the billing term as a choice

The paid plan's card SHALL present the catalog's billing terms as a set of equally reachable
options, with exactly one selected at a time, and SHALL show the selected term's price without
requiring further interaction.

For every term the card SHALL state **both** the per-month price **and** the amount actually
billed, together with the billing interval, so that neither figure can be read without the other.
The billed amount SHALL NOT be smaller, fainter, or otherwise subordinated to the point where the
per-month figure reads as the charge.

No term SHALL be hidden behind an additional interaction, and no term SHALL be styled as
unavailable or discouraged. Changing the selected term SHALL change only what is displayed and
SHALL start no checkout.

#### Scenario: Every term states its per-month price and its real charge

- **WHEN** a billing term is selected
- **THEN** the card shows that term's per-month price, the amount billed, and the billing interval

#### Scenario: The charge is not subordinated to the per-month figure

- **WHEN** any term is displayed
- **THEN** the amount actually billed is presented as readable, adjacent text rather than a
  de-emphasized footnote

#### Scenario: Every term is equally reachable

- **WHEN** the terms are presented
- **THEN** each is selectable directly, and none requires an extra step to discover

#### Scenario: Choosing a term buys nothing

- **WHEN** the user selects a different term
- **THEN** the displayed price changes and no checkout is started

#### Scenario: The terms are keyboard operable

- **WHEN** a keyboard user reaches the term options
- **THEN** each is reachable and selectable, and the selected one is announced as selected

### Requirement: A term's saving is computed from the catalog, never authored

Where a term is presented as cheaper than paying monthly, the saving SHALL be **derived** from the
catalog's prices — the term's billed amount against the monthly term's price over the same span —
and SHALL be expressed as both an amount of money and a percentage. No saving figure SHALL be
stored as text or authored as copy.

A change to any price in the catalog SHALL change every derived saving without an edit to any
surface, and a term that is **not** cheaper than paying monthly SHALL NOT be presented as a saving.

#### Scenario: The saving follows a price change

- **WHEN** a term's price or the monthly price changes in the catalog
- **THEN** the displayed saving changes accordingly, with no edit to page copy

#### Scenario: The saving is stated in money and percent

- **WHEN** a term that is cheaper than monthly is presented
- **THEN** its saving is shown both as an amount and as a percentage

#### Scenario: A term with no saving claims none

- **WHEN** a term costs the same as or more than paying monthly
- **THEN** no saving is claimed for it

### Requirement: An on-demand option prices a quantity the buyer chooses

The page SHALL offer a way to buy resume credits without a subscription, presented alongside the
billing terms, in which the buyer sets **how many** they need.

It SHALL present the catalog's unit price, a control for choosing a quantity within the catalog's
minimum and maximum, and — updating as the quantity changes — the **total that will be charged**
and **how many credits it grants**. The total SHALL be computed from the catalog's unit price and
the chosen quantity, and SHALL NOT be authored, stored, or supplied by the client at checkout.

The page SHALL state what a credit grants, that credits are spent only after any monthly allowance,
and that they do not expire. It SHALL state the minimum purchase where the buyer can encounter it,
rather than silently refusing a smaller quantity.

#### Scenario: The total and the credits follow the quantity

- **WHEN** the buyer changes the chosen quantity
- **THEN** the displayed total and the number of credits granted both update to match

#### Scenario: The total is the catalog's arithmetic

- **WHEN** a total is displayed for a quantity
- **THEN** it equals the catalog's unit price multiplied by that quantity

#### Scenario: The minimum is stated, not enforced silently

- **WHEN** the buyer attempts a quantity below the catalog's minimum
- **THEN** the page states the minimum rather than refusing without explanation

#### Scenario: What a credit is worth is stated where it is sold

- **WHEN** the on-demand option is presented
- **THEN** it states what one credit grants, that credits apply after the monthly allowance, and
  that they do not expire

#### Scenario: The quantity is operable without a pointer

- **WHEN** a keyboard user reaches the quantity control
- **THEN** the quantity can be set and adjusted from the keyboard, and its current value is
  available as text rather than only as a position

### Requirement: The page states honestly which option costs less

The page SHALL say so, and SHALL offer that subscription, where the chosen on-demand quantity would
cost **more** for a month's volume than a subscription that covers it — rather than presenting only
the larger amount.

The comparison SHALL be stated in terms the buyer can check — a volume over a stated period against
a stated price — and SHALL NOT imply a comparison the two models do not support. The page SHALL NOT
suppress the reverse case: where buying on demand costs less for the buyer's stated volume, the
page SHALL NOT claim the subscription is cheaper.

#### Scenario: Crossing the break-even offers the cheaper option

- **WHEN** the chosen quantity would cost more per month than a subscription covering that volume
- **THEN** the page states that the subscription costs less and offers it

#### Scenario: Below the break-even, no false claim is made

- **WHEN** the chosen quantity costs less than any subscription covering it
- **THEN** the page does not claim a subscription would be cheaper

#### Scenario: The comparison names its terms

- **WHEN** a cheaper option is pointed out
- **THEN** the statement names the volume and the period it is comparing over

### Requirement: The address selects a choice and never completes a purchase

When the address names a catalog entry, a billing term, or a credit quantity, the page SHALL open
with that selection applied and visible, and SHALL require the buyer's own action to start a
checkout.

A selection named in the address SHALL be applied only when it is valid — a sellable entry, a term
the catalog defines, a quantity within the catalog's bounds. An unknown, retired, or out-of-range
value SHALL open the page with nothing selected and SHALL NOT be presented as an error. The address
SHALL NOT be able to cause a charge, a redirect to a payment provider, or a change of entitlement
on its own.

#### Scenario: A named plan and term arrive selected

- **WHEN** the address names a sellable plan and a valid term
- **THEN** the page opens with that card and that term selected

#### Scenario: A named quantity arrives set

- **WHEN** the address names a credit quantity within the catalog's bounds
- **THEN** the on-demand option opens with that quantity set and its total shown

#### Scenario: An address alone never charges

- **WHEN** the page is opened from any address
- **THEN** no checkout is started until the buyer activates a purchase action

#### Scenario: An unusable selection is not an error

- **WHEN** the address names an unknown, retired, or out-of-range value
- **THEN** the page opens with nothing selected and reports no error

### Requirement: Buying leaves for the provider, and a failure changes nothing

Activating a purchase SHALL start a checkout for exactly the selection shown — the plan and term,
or the credit quantity — and send the buyer to the provider's approval flow. The page SHALL show a
pending state while starting, and SHALL NOT be able to start two checkouts from one activation.

A failure to start SHALL leave the page usable with the selection intact and SHALL state that
nothing was charged. Abandoning the provider's flow and returning SHALL leave the page unchanged
and SHALL NOT be reported as a failure.

Every purchase control's accessible name SHALL identify what it buys — the plan and term, or the
quantity — rather than a bare verb.

#### Scenario: The checkout matches what is on screen

- **WHEN** the buyer activates the purchase for a selected plan and term
- **THEN** the checkout started is for that plan and that term

#### Scenario: One activation is one checkout

- **WHEN** a purchase control is activated more than once before it resolves
- **THEN** only one checkout is started

#### Scenario: A failure keeps the selection and charges nothing

- **WHEN** starting a checkout fails
- **THEN** the page states that nothing was charged, and the chosen plan, term or quantity is
  still selected

#### Scenario: Abandoning at the provider is not a failure

- **WHEN** the buyer returns without completing the provider's approval
- **THEN** the page is unchanged and no failure is reported

#### Scenario: Purchase controls say what they buy

- **WHEN** a purchase control renders
- **THEN** its accessible name identifies the plan and term, or the quantity, being bought

### Requirement: The page is legible before its data arrives and when it fails

The page SHALL be understandable while the caller's entitlements are still loading and when they
cannot be fetched, and SHALL never present a control that silently does nothing.

While entitlements are unknown the page SHALL still present the catalog — prices do not depend on
who is asking — and SHALL NOT assert which plan the caller is on until it knows. When entitlements
cannot be fetched, the page SHALL say so and offer a retry, SHALL NOT mark any plan as current, and
SHALL NOT prevent the buyer from reading prices.

#### Scenario: Prices render before the caller is known

- **WHEN** the page renders before entitlements have loaded
- **THEN** the catalog and its prices are shown, and no plan is asserted to be the caller's current
  one

#### Scenario: A failed entitlement lookup still shows prices

- **WHEN** the entitlement lookup fails
- **THEN** the page states that the caller's plan could not be loaded, offers a retry, and still
  presents the catalog

#### Scenario: No control is inert

- **WHEN** a purchase cannot be started because a dependency is unavailable
- **THEN** the control is presented as unavailable with the reason, rather than doing nothing when
  activated

### Requirement: The page makes no claim the product does not honor

Every capability, allowance, and price the page states SHALL come from the catalog, which is bound
by the existing rule that it advertises only capabilities that ship and states a cap wherever one
is enforced.

The page SHALL NOT present a countdown, an expiring offer, a scarcity claim, or an urgency device
that does not correspond to something the product actually enforces. A price presented as a
reduction SHALL be a reduction against a price the catalog actually defines.

#### Scenario: Every stated allowance is the enforced one

- **WHEN** a card states an allowance
- **THEN** it is the allowance the meter enforces for that plan

#### Scenario: No invented urgency

- **WHEN** the page is rendered
- **THEN** it contains no countdown, expiring offer, or scarcity claim that the product does not
  enforce

#### Scenario: A reduction is against a real price

- **WHEN** a price is presented as reduced
- **THEN** the price it is reduced from is one the catalog defines

### Requirement: The app says what still works when the resumes run out

When a Pro account has used its monthly resumes, the app SHALL say when they return, that cover
letters, translations, career profile additions and assessments keep working, and how to
get more. A request refused by a safety limit SHALL say, in friendly words, when to try
again. It SHALL NOT state the limit, blame a fault, or offer a purchase.

#### Scenario: The three hundredth resume is used

- **WHEN** a Pro account with no resumes left starts another
- **THEN** the app gives the return date and how to get more, and writing a cover letter stays open

#### Scenario: A safety limit is reached

- **WHEN** a request is refused with `429`
- **THEN** the app says when to try again, and shows no figure, upgrade or purchase

### Requirement: The plans page and checkout show Pro's one limit and what is unlimited

Wherever the app shows Pro for sale, it SHALL state 300 matched resumes each month, and each unlimited feature,
from the catalog, and SHALL state no daily limit. The price and the billing terms SHALL be the catalog's, unchanged by this
requirement.

#### Scenario: A buyer compares the plans

- **WHEN** the plans page renders in either language
- **THEN** Pro's card states 300 resumes each month, and its unlimited features, with no note about daily limits

#### Scenario: A buyer reaches checkout

- **WHEN** checkout opens for Pro on any term
- **THEN** the order's list states the same 300 and the same unlimited features
