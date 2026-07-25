## MODIFIED Requirements

### Requirement: Signed-out entry presents value alongside the auth form

The signed-out entry surface SHALL present, in a split layout, product value content — what the
product does, a before→after transformation illustration, and its ATS-safe guarantee — alongside
the authentication form, so a first-time visitor understands the product before signing in. The
value content SHALL be reachable without authenticating, and on narrow viewports the form SHALL
remain reachable without scrolling past the marketing content.

The entry surface SHALL carry the **same visual language as the authenticated app** — the same
brand mark and product name, the same type scale, and the same panel and control treatments — so
signing in is not a change of product. Because it is the first and only screen an unauthenticated
visitor can reach, it SHALL NOT be left on a superseded design when the authenticated surfaces are
restyled.

#### Scenario: Value and form are both present when signed out

- **WHEN** an unauthenticated visitor opens the entry surface
- **THEN** both the product value content and the authentication form are shown

#### Scenario: Entry and authenticated app share one visual language

- **WHEN** a visitor signs in
- **THEN** the brand mark, product name, type scale, and control treatments are continuous across
  the entry surface and the authenticated shell

#### Scenario: No pre-auth LLM call

- **WHEN** the entry surface renders its before→after demo
- **THEN** the demo is illustrative and triggers no billable pipeline call
