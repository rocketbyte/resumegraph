# auth-experience Specification

## Purpose

TBD - created by archiving change web-auth-experience. Update Purpose after archive.

## Requirements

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

### Requirement: Sign in supports Google and email/password

The entry form SHALL offer sign-in with Google and sign-in with email and password, and SHALL
present sign-in and create-account as distinct modes. Submitting valid credentials SHALL
authenticate the user and hand off to the authenticated app; submission SHALL show a pending
state while in flight.

#### Scenario: Email/password sign-in succeeds

- **WHEN** a registered user submits a correct email and password
- **THEN** the user is authenticated and handed off to the app

#### Scenario: Google sign-in succeeds

- **WHEN** the user chooses Google and completes the provider flow
- **THEN** the user is authenticated and handed off to the app

#### Scenario: Pending state during submit

- **WHEN** a sign-in request is in flight
- **THEN** the submit control shows a pending state and cannot be double-submitted

### Requirement: Account creation with email and password

The entry form SHALL allow creating an account with email and password, communicating password
constraints, and on success SHALL authenticate the new user and hand off to the app.

#### Scenario: New account is created and signed in

- **WHEN** a visitor submits a valid new email and an acceptable password in create-account mode
- **THEN** an account is created, the user is authenticated, and handed off to the app

### Requirement: Password recovery flow

The entry surface SHALL provide a forgot-password flow that accepts an email and requests a
password-reset email, then shows a confirmation state and a way back to sign-in. The confirmation
SHALL NOT reveal whether an account exists for the submitted email.

#### Scenario: Reset request confirms without disclosing account existence

- **WHEN** a user submits an email in the forgot-password flow
- **THEN** a reset email is requested and the same confirmation is shown regardless of whether the
  email is registered

#### Scenario: Return to sign-in after reset

- **WHEN** the reset confirmation is shown
- **THEN** the user can return to the sign-in form

### Requirement: Authentication errors surface as friendly messages

The form SHALL map provider error conditions (for example wrong password, unknown user,
email-already-in-use, weak password, closed popup, network failure) to clear inline messages, and
SHALL keep the user on the form to retry rather than dead-ending.

#### Scenario: Wrong credentials show a retryable message

- **WHEN** sign-in fails due to invalid credentials
- **THEN** a clear inline error is shown and the user can correct and resubmit

#### Scenario: Duplicate email on create is explained

- **WHEN** account creation fails because the email already exists
- **THEN** the form explains this and offers to switch to sign-in
