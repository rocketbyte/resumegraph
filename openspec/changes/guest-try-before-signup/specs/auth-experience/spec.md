## MODIFIED Requirements

### Requirement: Signed-out entry presents value alongside the auth form

The signed-out entry surface SHALL present, in a split layout, product value content — what the
product does, a before→after transformation illustration, and its ATS-safe guarantee — alongside
the authentication form, so a first-time visitor understands the product before signing in. The
value content SHALL be reachable without authenticating, and on narrow viewports the form SHALL
remain reachable without scrolling past the marketing content.

The entry surface SHALL carry the **same visual language as the authenticated app** — the same
brand mark and product name, the same type scale, and the same panel and control treatments — so
signing in is not a change of product. Because it is the screen most unauthenticated visitors
reach, it SHALL NOT be left on a superseded design when the authenticated surfaces are restyled.

A signed-out visitor at a guest entry (`/try`, `/try/tailor`) SHALL instead be shown the launch
screen defined by the `guest-access` capability, and taken into the app without signing in. Every
other signed-out address SHALL show this entry surface.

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

#### Scenario: A guest entry skips the sign-in form

- **WHEN** a signed-out visitor opens `/try`
- **THEN** the launch screen is shown instead of the entry surface

## ADDED Requirements

### Requirement: A guest signs up from where they are

The guest layout SHALL offer sign-up — from its "Save my resume" action and from any limit the guest
reaches — supporting Google and email/password, which links the credential to the guest's account.
When the email or Google account already exists, the prompt SHALL offer to sign in to it and SHALL
then claim the guest's documents. After success the full app SHALL appear around the screen the
guest was on. Errors SHALL use the existing friendly authentication messages.

#### Scenario: Sign-up keeps the visitor in place

- **WHEN** a guest signs up from "Save my resume" while editing a document
- **THEN** the prompt closes and the full app appears around the same document

#### Scenario: An existing email signs in and keeps the work

- **WHEN** a guest enters an email that already has an account and then its password
- **THEN** they are signed in to that account and the guest's documents are in it
