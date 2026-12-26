# marketing-site (delta)

## MODIFIED Requirements

### Requirement: Pricing is generated from the plan catalog

The commercial page's plan names, taglines, prices, billing terms, and inclusions SHALL be derived
from the shared plan catalog rather than authored as page copy, so the page cannot state a price or
an allowance the product does not honor. Plans SHALL be presented in the catalog's price-ascending
order, and the plan the catalog marks as featured SHALL be the one the page emphasizes — the page
SHALL NOT choose an ordering or an emphasis of its own.

The pricing section SHALL present only plans the catalog has **not retired**, so a visitor is never shown a plan
they cannot buy. Where a plan defines several billing terms, the section SHALL present its default
term's price and SHALL state that other terms exist and where they are chosen, rather than
implying the default is the only price.

The section SHALL cover **on-demand credits** alongside subscription plans, stating the catalog's
unit price for each quantity band, the smallest purchase's total and what a credit grants, and SHALL make clear which entries recur and which are a
single charge. Because the commercial page is statically rendered, it SHALL NOT present a live
quantity calculator; it SHALL state the unit prices and lead the visitor to the application's plan
selection page, rather than rendering a control that cannot compute.

Every price-bearing figure the section shows — including a term's saving — SHALL be the catalog's
derived value rather than authored text.

The call to action SHALL lead a visitor to the point of purchase for the entry they chose, and
SHALL identify that entry to the application so the choice is not lost in transit. The commercial
page SHALL NOT itself start a checkout, because it holds no session and does not know who the
visitor is.

#### Scenario: Advertised plans match the catalog

- **WHEN** the pricing section is rendered
- **THEN** every plan's name, tagline, price, term, and inclusions are the catalog's values

#### Scenario: A catalog change reaches the page without editing copy

- **WHEN** a plan's price or inclusions change in the catalog
- **THEN** the rendered page reflects the change with no edit to the page's content

#### Scenario: Retired plans are not advertised

- **WHEN** the pricing section is rendered while the catalog holds a retired plan
- **THEN** that plan does not appear

#### Scenario: Other terms are acknowledged, not hidden

- **WHEN** a plan defining several terms is rendered
- **THEN** its default term's price is shown together with a statement that other terms are
  available and where to choose them

#### Scenario: Plans are ordered cheapest first

- **WHEN** the pricing section is rendered
- **THEN** the plans appear in the catalog's price-ascending order

#### Scenario: Emphasis comes from the catalog

- **WHEN** the catalog marks a different plan as featured
- **THEN** the page emphasizes that plan, with no change to the page's rendering code

#### Scenario: Credits appear with their unit price and grant

- **WHEN** the pricing section is rendered
- **THEN** on-demand credits are shown with each band's unit price, the smallest purchase's total
  and what one credit grants

#### Scenario: The static page renders no calculator

- **WHEN** the pricing section presents on-demand credits
- **THEN** it states the unit price and links to the application's plan selection page, and
  presents no quantity control it cannot compute

#### Scenario: Recurring and one-time are distinguishable

- **WHEN** a visitor reads the pricing section
- **THEN** each entry states whether it is a recurring charge or a single charge

#### Scenario: A saving shown here is the derived one

- **WHEN** the pricing section presents a term as cheaper
- **THEN** the figure shown is the catalog's derived saving, not authored text

#### Scenario: The call to action carries the chosen entry

- **WHEN** a visitor selects a plan's or a product's call to action
- **THEN** they are sent to the application's plan selection page for that specific entry

#### Scenario: The page starts no checkout

- **WHEN** a visitor selects a plan's call to action
- **THEN** they are sent to the application to sign in and purchase, and no checkout is created
  from the commercial page

#### Scenario: The destination names only a catalog entry

- **WHEN** a call-to-action destination is built
- **THEN** it identifies a catalog entry and carries no visitor identity, amount, or tracking
  parameter

## ADDED Requirements

### Requirement: The pricing section says what unlimited means

Where a plan's card says "unlimited", the pricing section SHALL state beside the card's list, in
readable text and not behind an asterisk or a link, that it means no monthly limit and what the daily
safety limits are. The figures SHALL come from the catalog. The FAQ and the terms of service SHALL
state the same limits, their purpose, and what happens when the monthly resumes are used, in English
and Spanish.

#### Scenario: A visitor reads Pro's card

- **WHEN** the pricing section is rendered in either language
- **THEN** Pro states 300 matched resumes each month, its unlimited features, and the daily safety
  limits, without the visitor opening anything

#### Scenario: A safety limit changes

- **WHEN** a daily safety limit changes in the catalog
- **THEN** the pricing section and the FAQ state the new figure with no copy edit

#### Scenario: Resumes are never called unlimited

- **WHEN** any page of the commercial site is rendered
- **THEN** no text describes matched resumes as unlimited
