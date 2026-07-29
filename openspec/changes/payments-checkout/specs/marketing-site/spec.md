## MODIFIED Requirements

### Requirement: Pricing is generated from the plan catalog

The commercial page's plan names, prices, billing cadence, and inclusions SHALL be derived from the
shared plan catalog rather than authored as page copy, so the page cannot state a price or an
allowance the product does not honor.

The pricing section SHALL cover **one-time products** alongside subscription plans, presenting each
one-time product's name, price, and what it grants, and SHALL make clear which entries recur and
which are a single charge.

The call to action SHALL lead a visitor to the point of purchase for the entry they chose. The
commercial page SHALL NOT itself start a checkout, because it holds no session and does not know
who the visitor is.

#### Scenario: Advertised plans match the catalog

- **WHEN** the pricing section is rendered
- **THEN** every plan's name, price, cadence, and inclusions are the catalog's values

#### Scenario: A catalog change reaches the page without editing copy

- **WHEN** a plan's price or inclusions change in the catalog
- **THEN** the rendered page reflects the change with no edit to the page's content

#### Scenario: One-time products appear with their grant

- **WHEN** the pricing section is rendered
- **THEN** each one-time product is shown with its name, price, and what it grants

#### Scenario: Recurring and one-time are distinguishable

- **WHEN** a visitor reads the pricing section
- **THEN** each entry states whether it is a recurring charge or a single charge

#### Scenario: The page starts no checkout

- **WHEN** a visitor selects a plan's call to action
- **THEN** they are sent to the application to sign in and purchase, and no checkout is created
  from the commercial page
