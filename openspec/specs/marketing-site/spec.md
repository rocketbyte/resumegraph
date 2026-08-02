# marketing-site Specification

## Purpose

TBD - created by archiving change public-marketing-site. Update Purpose after archive.

## Requirements

### Requirement: A public commercial page explains and sells the product

The system SHALL serve a public page, reachable without authentication, that states what the
product does, how it works, and what it costs, and that offers a call to action leading into the
application. It SHALL be usable by a visitor who has never signed in and SHALL NOT require any
personal data to view.

#### Scenario: An anonymous visitor sees the product explained

- **WHEN** a visitor with no session opens the public page
- **THEN** the page renders the product's purpose, how it works, and its pricing without any
  sign-in prompt

#### Scenario: The call to action leads into the app

- **WHEN** the visitor activates the primary call to action
- **THEN** they are taken to the application, which owns sign-in and sign-up

### Requirement: Pricing is generated from the plan catalog

The commercial page's plan names, taglines, prices, billing cadence, and inclusions SHALL be
derived from the shared plan catalog rather than authored as page copy, so the page cannot state a
price or an allowance the product does not honor. Plans SHALL be presented in the catalog's
price-ascending order, and the plan the catalog marks as featured SHALL be the one the page
emphasizes — the page SHALL NOT choose an ordering or an emphasis of its own.

The pricing section SHALL cover **one-time products** alongside subscription plans, presenting each
one-time product's name, price, and what it grants, and SHALL make clear which entries recur and
which are a single charge.

The call to action SHALL lead a visitor to the point of purchase for the entry they chose, and
SHALL identify that entry to the application so the choice is not lost in transit. The commercial
page SHALL NOT itself start a checkout, because it holds no session and does not know who the
visitor is.

#### Scenario: Advertised plans match the catalog

- **WHEN** the pricing section is rendered
- **THEN** every plan's name, tagline, price, cadence, and inclusions are the catalog's values

#### Scenario: A catalog change reaches the page without editing copy

- **WHEN** a plan's price or inclusions change in the catalog
- **THEN** the rendered page reflects the change with no edit to the page's content

#### Scenario: Plans are ordered cheapest first

- **WHEN** the pricing section is rendered
- **THEN** the plans appear in the catalog's price-ascending order

#### Scenario: Emphasis comes from the catalog

- **WHEN** the catalog marks a different plan as featured
- **THEN** the page emphasizes that plan, with no change to the page's rendering code

#### Scenario: One-time products appear with their grant

- **WHEN** the pricing section is rendered
- **THEN** each one-time product is shown with its name, price, and what it grants

#### Scenario: Recurring and one-time are distinguishable

- **WHEN** a visitor reads the pricing section
- **THEN** each entry states whether it is a recurring charge or a single charge

#### Scenario: The call to action carries the chosen entry

- **WHEN** a visitor selects a plan's or a product's call to action
- **THEN** they are sent to the application's plan selection destination for that specific entry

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

#### Scenario: Content is present without executing script

- **WHEN** the page's HTML response is inspected with scripting disabled
- **THEN** the product explanation and pricing are present in the markup

#### Scenario: Document metadata is served

- **WHEN** the page is fetched
- **THEN** its title, description, canonical URL, and social preview tags are present

### Requirement: The commercial surface holds no session and no personal data

The commercial page SHALL NOT authenticate, SHALL NOT read or write the application's session
storage, and SHALL NOT collect personal data. It SHALL be served from an origin separate from the
application's.

#### Scenario: No authentication happens on the public page

- **WHEN** the public page loads
- **THEN** no sign-in occurs and no session token is read or written

#### Scenario: The surfaces are origin-separated

- **WHEN** the two properties are served
- **THEN** the commercial page and the application are on different origins
