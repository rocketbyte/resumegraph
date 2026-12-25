## MODIFIED Requirements

### Requirement: Pricing is generated from the plan catalog

The commercial page's plan names, taglines, prices, billing terms, and inclusions SHALL be derived
from the shared plan catalog rather than authored as page copy, so the page cannot state a price or
an allowance the product does not honor. Plans SHALL be presented in the catalog's price-ascending
order, and the plan the catalog marks as featured SHALL be the one the page emphasizes — the page
SHALL NOT choose an ordering or an emphasis of its own.

The pricing section SHALL be **rendered from the shared billing components at build time**, not from
markup this page declares. The page SHALL NOT hold its own plan markup or its own plan styling, so
a presentation rule cannot hold on one surface and not the other.

The pricing section SHALL present only plans the catalog has **not retired**, so a visitor is never shown a plan
they cannot buy.

Where a plan defines several billing terms, the section SHALL let the visitor **choose among them on
the page**, and SHALL pre-select the catalog's default term. Every term SHALL state its own
per-month rate, its own billed amount, and its own derived saving, and SHALL carry its own call to
action addressing that term. No term SHALL be hidden behind an extra step or styled as the wrong
answer — the only nudge SHALL be which term is pre-selected.

Because the page runs no script, the selector SHALL work without one: every term's figures SHALL be
present in the delivered markup, and choosing a term SHALL reveal figures already there rather than
compute new ones. The selector SHALL NOT claim interaction semantics it cannot honor — it SHALL be a
native grouped control rather than roles that promise script-managed behavior.

The section SHALL cover **on-demand credits** alongside subscription plans, stating the catalog's
unit price and what a credit grants, and SHALL make clear which entries recur and which are a
single charge. Because the commercial page is statically rendered, it SHALL NOT present a live
quantity calculator; it SHALL state the unit price and lead the visitor to the application's plan
selection page, rather than rendering a control that cannot compute.

Every price-bearing figure the section shows — including a term's saving — SHALL be the catalog's
derived value rather than authored text.

The call to action SHALL lead a visitor to the point of purchase for the entry they chose, and
SHALL identify that entry to the application so the choice is not lost in transit. The commercial
page SHALL NOT itself start a checkout, because it holds no session and does not know who the
visitor is. The page SHALL reach the shared components through their **static rendering entry
point**, which supplies the call to action itself, so this page has no means of rendering a
purchase control.

#### Scenario: The pricing section is rendered from the shared components

- **WHEN** the pricing section is built
- **THEN** it is produced by rendering the shared billing components, and this page declares no
  plan markup of its own

#### Scenario: The page cannot render a purchase control

- **WHEN** the pricing section is built
- **THEN** it is rendered through the static entry point, which accepts no caller-supplied action,
  and every rendered call to action is a link

#### Scenario: Advertised plans match the catalog

- **WHEN** the pricing section is rendered
- **THEN** every plan's name, tagline, price, term, and inclusions are the catalog's values

#### Scenario: A catalog change reaches the page without editing copy

- **WHEN** a plan's price or inclusions change in the catalog
- **THEN** the rendered page reflects the change with no edit to the page's content

#### Scenario: Retired plans are not advertised

- **WHEN** the pricing section is rendered while the catalog holds a retired plan
- **THEN** that plan does not appear

#### Scenario: Every term can be chosen on the page

- **WHEN** a plan defining several terms is rendered
- **THEN** each term is offered as a control, the catalog's default is pre-selected, and no term
  requires an extra step to reach

#### Scenario: Every term states its own figures

- **WHEN** a plan defining several terms is rendered
- **THEN** each term's per-month rate, billed amount, and derived saving are present in the
  delivered markup

#### Scenario: The selector works with scripting disabled

- **WHEN** a visitor with scripting disabled chooses a different term
- **THEN** that term's figures and its call to action are shown, because they were already in the
  markup

#### Scenario: Each term carries its own destination

- **WHEN** a visitor chooses a term and follows its call to action
- **THEN** the destination names that term, so the choice made here survives into the application

#### Scenario: A term with no saving states no saving

- **WHEN** the term the savings are measured against is selected
- **THEN** no saving is claimed for it, and the absence is explained rather than left blank

#### Scenario: Plans are ordered cheapest first

- **WHEN** the pricing section is rendered
- **THEN** the plans appear in the catalog's price-ascending order

#### Scenario: Emphasis comes from the catalog

- **WHEN** the catalog marks a different plan as featured
- **THEN** the page emphasizes that plan, with no change to the page's rendering code

#### Scenario: Credits appear with their unit price and grant

- **WHEN** the pricing section is rendered
- **THEN** on-demand credits are shown with the catalog's unit price and what one credit grants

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

### Requirement: The page is statically rendered and crawlable

The commercial page SHALL deliver its content as HTML in the initial response — not assembled by
client-side script after load — and SHALL carry the document metadata search engines and link
previews consume: a title, a description, canonical link, and social preview tags.

Rendering shared components into this page SHALL NOT introduce a client runtime. The built page
SHALL load no framework runtime, and any component rendered into it SHALL produce its complete
content as markup.

#### Scenario: Content is present without executing script

- **WHEN** the page's HTML response is inspected with scripting disabled
- **THEN** the product explanation and pricing are present in the markup

#### Scenario: Sharing components adds no runtime

- **WHEN** the built page is inspected
- **THEN** it loads no framework runtime, and no shared component has contributed a script to it

#### Scenario: Document metadata is served

- **WHEN** the page is fetched
- **THEN** its title, description, canonical URL, and social preview tags are present
