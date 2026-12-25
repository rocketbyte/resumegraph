# checkout Specification

## Purpose

TBD - created by archiving change checkout-page. Update Purpose after archive.

## Requirements

### Requirement: The checkout page reads its selection from the link

The product SHALL expose a `/checkout` page that determines what is being bought from URL
parameters naming a plan and billing term, or a credit quantity. The page SHALL resolve those
parameters through the same validation that governs any other untrusted selection of a catalog
entry, and SHALL act on at most one selection.

Parameters SHALL be plain and readable. The selection SHALL NOT be encoded, obfuscated, or
digested in a form that prevents a person reading the link from seeing what it selects.

#### Scenario: A plan link opens on that plan

- **WHEN** `/checkout` is opened with a plan identifier and a billing term the plan offers
- **THEN** the page opens with that plan and that term selected

#### Scenario: A plan link without a term uses the plan's default

- **WHEN** `/checkout` is opened naming a purchasable plan and no term
- **THEN** the page opens with that plan on its default term

#### Scenario: A credit link opens on that quantity

- **WHEN** `/checkout` is opened with a valid credit quantity
- **THEN** the page opens as an on-demand purchase of that quantity

#### Scenario: The link is legible

- **WHEN** a checkout link is inspected by a person
- **THEN** the selected plan, term, or quantity is readable directly from the URL without decoding

### Requirement: No amount is accepted from the client

The price of a selection SHALL be derived from the catalog. No amount, total, unit price,
discount, or currency SHALL be read from the URL, from a request body, or from any other
client-supplied value, at any point in the checkout path.

A checkout SHALL start for the amount the catalog gives for the selected item, and for no other
amount.

#### Scenario: An amount in the link is ignored

- **WHEN** `/checkout` is opened with a parameter naming a price, total, or discount
- **THEN** it has no effect on what is displayed or on what is charged, and the catalog amount is
  used

#### Scenario: The started checkout matches the catalog

- **WHEN** a checkout is started from the page
- **THEN** the amount sent to the provider is the amount the catalog gives for that item

#### Scenario: A changed selection is repriced from the catalog

- **WHEN** the link is edited to name a different plan
- **THEN** that plan is displayed and charged at its own catalog price, and no price from the
  previous selection carries over

### Requirement: The page shows what is being bought before it is bought

The page SHALL display, before any payment can be submitted, what is being purchased and the
amount that will actually be charged. For a subscription this SHALL include the plan, the term,
and the amount billed on that term — not only a per-month rate. For an on-demand purchase it
SHALL include the quantity, the unit price, and the total.

#### Scenario: A subscription states what is billed

- **WHEN** the page opens on a plan whose term bills less often than monthly
- **THEN** it shows both the per-month rate and the amount actually billed on that term

#### Scenario: An on-demand purchase states its total

- **WHEN** the page opens on a credit quantity
- **THEN** it shows the quantity, the unit price, and the total to be charged

### Requirement: An on-demand quantity is adjustable on the page

When the selection is an on-demand purchase, the page SHALL let the buyer change the quantity
without leaving the page, and SHALL recompute the total from the catalog each time it changes.

A quantity below the catalog's minimum or above its maximum SHALL be refused rather than
silently adjusted, and SHALL prevent payment while it is invalid.

#### Scenario: Changing the quantity reprices

- **WHEN** the buyer changes the quantity
- **THEN** the total updates to the catalog price for the new quantity, before any payment is
  submitted

#### Scenario: An out-of-range quantity is refused

- **WHEN** the buyer enters a quantity outside the catalog's permitted range
- **THEN** the page reports it as not purchasable and does not start a checkout for a different
  quantity

#### Scenario: The charged quantity is the displayed quantity

- **WHEN** a checkout starts after the quantity has been changed
- **THEN** the quantity charged is the one displayed at the moment of submission

### Requirement: A link naming nothing buyable is an ordinary state

The page SHALL open with nothing selected, and SHALL direct the buyer to choose a plan, when the
parameters name no purchasable selection — an unknown identifier, a retired plan, a term the plan
does not offer, both a plan and a quantity, or an out-of-range quantity. This SHALL NOT be
reported as an application error.

#### Scenario: A retired plan sends the buyer to choose

- **WHEN** `/checkout` is opened naming a plan that is no longer sold
- **THEN** the page opens with nothing selected and offers the buyer a route to the plans page

#### Scenario: An ambiguous link is refused rather than guessed

- **WHEN** `/checkout` is opened naming both a plan and a credit quantity
- **THEN** neither is selected and no checkout starts

#### Scenario: A stale link is not an error

- **WHEN** the parameters name nothing purchasable
- **THEN** no error is reported to error tracking and the page renders normally

### Requirement: Entitlement follows the payment event, never the browser

The page SHALL NOT be the authority on whether a payment succeeded. A client-side completion
signal MAY update what the buyer sees and SHALL NOT, by itself, grant a plan, add credits, or
change any recorded entitlement.

#### Scenario: A client-reported success grants nothing

- **WHEN** the page reports a completed payment that no verified provider event corresponds to
- **THEN** no plan, credit balance, or entitlement changes
