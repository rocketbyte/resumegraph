## ADDED Requirements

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

The commercial page's plan names, prices, billing cadence, and inclusions SHALL be derived from the
shared plan catalog rather than authored as page copy, so the page cannot state a price or an
allowance the product does not honor.

#### Scenario: Advertised plans match the catalog

- **WHEN** the pricing section is rendered
- **THEN** every plan's name, price, cadence, and inclusions are the catalog's values

#### Scenario: A catalog change reaches the page without editing copy

- **WHEN** a plan's price or inclusions change in the catalog
- **THEN** the rendered page reflects the change with no edit to the page's content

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
