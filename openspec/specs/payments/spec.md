# payments Specification

## Purpose

TBD - created by archiving change payments-checkout. Update Purpose after archive.

## Requirements

### Requirement: A provider-agnostic payment port

`libs/core` SHALL define a `PaymentPort` covering starting a checkout, confirming an approved one,
cancelling a subscription, and turning a signed provider notification into a domain event. The port
and its types SHALL be framework-free and SHALL NOT name any provider, provider identifier format,
or provider event name.

Exactly one adapter SHALL implement the port, and the provider's SDK or HTTP surface SHALL appear
only inside that adapter.

#### Scenario: The domain layer names no provider

- **WHEN** the payment port and its types are inspected
- **THEN** they contain no provider name, provider event name, or provider SDK import

#### Scenario: A second provider is an adapter

- **WHEN** a different provider is introduced
- **THEN** it is added as an implementation of the same port with no change to the port, the domain
  event model, or the use-case that applies events

### Requirement: Provider notifications are normalized into a closed domain event set

The adapter SHALL translate provider notifications into a closed set of domain payment events —
subscription activated, subscription cancelled, subscription ended, credits purchased, and payment
refunded — each carrying the account it belongs to and a stable event identifier.

A recognized notification that the product does not act on SHALL be accepted and reported as no
event, rather than treated as an error.

#### Scenario: A lifecycle notification becomes a domain event

- **WHEN** the provider notifies that a subscription became active
- **THEN** the adapter yields a subscription-activated domain event carrying the account, the plan,
  and the provider's subscription reference

#### Scenario: An unhandled notification type is not an error

- **WHEN** the provider sends a valid notification of a type the product does not act on
- **THEN** the request succeeds and no state changes

### Requirement: The account is correlated through a provider-echoed reference

Checkout SHALL carry the account identifier in a provider field that the provider echoes back on
its notifications, so an incoming event resolves to an account without a server-side lookup table
of pending checkouts.

The account identifier SHALL be the only account data sent to the provider. No resume text, no
interview answer, and no profile name SHALL be included in a checkout request.

#### Scenario: An event resolves to its account

- **WHEN** a payment event arrives for a checkout started by a given account
- **THEN** it resolves to that account without consulting any record written before the redirect

#### Scenario: Checkout carries no personal data

- **WHEN** a checkout request is built
- **THEN** it contains the account identifier, the item, and the return destinations, and no other
  account data

### Requirement: The webhook route is unauthenticated and signature-verified

The API SHALL expose a payment webhook route that requires no session, because the provider has
none. Authorization SHALL be a verified signature over the **exact bytes received**; the body SHALL
NOT be parsed, re-serialized, or otherwise altered before verification.

A request whose signature does not verify SHALL be refused with an unauthorized response, SHALL
change no state, and SHALL NOT be reported as an application error.

#### Scenario: A verified notification is applied

- **WHEN** a notification arrives with a valid signature
- **THEN** it is applied and the request succeeds

#### Scenario: An unverified notification changes nothing

- **WHEN** a notification arrives with a missing or invalid signature
- **THEN** the request is refused as unauthorized, no state changes, and no error report is emitted

#### Scenario: Verification sees the bytes as sent

- **WHEN** a notification body is verified
- **THEN** verification is performed against the raw received body rather than a re-serialized form

### Requirement: Applying a payment event is idempotent

Each payment event SHALL be applied at most once, identified by its stable event identifier and
recorded in the same atomic operation that applies its effect. A repeat of an already-applied event
SHALL change no state and SHALL report success, because a provider retries any non-success response.

#### Scenario: A redelivered event is applied once

- **WHEN** the same payment event is delivered more than once
- **THEN** its effect is applied exactly once and every delivery reports success

#### Scenario: A credit purchase redelivered does not double-credit

- **WHEN** a credits-purchased event for one purchase is delivered twice
- **THEN** the account's credit balance increases by the purchased amount once

### Requirement: Buyer return and provider notification converge on one state

The API SHALL expose a confirmation route that the application calls when the buyer returns from
the provider's approval flow, which SHALL read the current state from the provider and apply the
resulting event immediately, so an entitlement is granted without waiting for a notification.

The confirmation path and the notification path SHALL produce the same event identity for the same
underlying outcome, so whichever arrives second changes nothing.

#### Scenario: A returning buyer is entitled immediately

- **WHEN** a buyer completes approval and the application confirms the reference
- **THEN** the entitlement is applied and reflected in the caller's usage view without waiting for
  a provider notification

#### Scenario: An abandoned return is still applied

- **WHEN** a buyer approves a purchase and never returns to the application
- **THEN** the provider notification applies the entitlement

#### Scenario: Both paths together apply once

- **WHEN** a purchase is confirmed on return and the provider also notifies for the same purchase
- **THEN** the entitlement is applied exactly once

### Requirement: Checkout refuses when the provider price differs from the catalog

Before starting a subscription checkout, the system SHALL compare the configured provider plan's
amount and currency against the catalog's, and SHALL refuse to start checkout when they differ,
reporting both values.

#### Scenario: A drifted provider price blocks checkout

- **WHEN** the configured provider plan charges an amount different from the catalog's price
- **THEN** checkout is refused with an error naming the catalog amount and the provider amount, and
  no checkout is created at the provider

#### Scenario: A matching price proceeds

- **WHEN** the configured provider plan's amount and currency match the catalog
- **THEN** checkout is created and an approval destination is returned

### Requirement: Subscription state is recorded and owner-scoped

A `SubscriptionStore` port SHALL persist, per account, the plan, the provider, the provider's
subscription reference, the status, the current period end, and whether cancellation is pending.
It SHALL be readable and writable only for the owning account.

The recorded subscription SHALL be the source of truth for the plan the meter enforces.

#### Scenario: Activation records the subscription

- **WHEN** a subscription-activated event is applied
- **THEN** the account's subscription record holds that plan, the provider reference, an active
  status, and the period end

#### Scenario: Another account's subscription is not readable

- **WHEN** a caller requests subscription state
- **THEN** only their own account's record is returned

### Requirement: Cancellation preserves the paid period

Cancelling a subscription SHALL request cancellation at the provider and mark the record as pending
cancellation, and SHALL leave the plan and its allowance in force until the paid period ends. When
the subscription ends, the account SHALL fall back to the free plan.

#### Scenario: A cancelled plan keeps working until the period ends

- **WHEN** an account cancels mid-period
- **THEN** its plan and allowance are unchanged, and the account is shown as ending at the period end

#### Scenario: An ended subscription falls back to free

- **WHEN** a subscription-ended event is applied
- **THEN** the account's enforced plan becomes the free plan

### Requirement: Purchases are recorded without payment instrument data

Every completed purchase SHALL be recorded with the account, what was bought, the amount, the
provider's reference, the status, and the time.

The system SHALL NOT receive, store, or log any payment instrument data, payer name, or payer
contact detail. Provider references SHALL NOT be attached to observability spans.

#### Scenario: A purchase is recorded

- **WHEN** a one-time purchase completes
- **THEN** a record exists holding the account, the item, the amount, the provider reference, and
  the time

#### Scenario: No instrument data is held

- **WHEN** any payment record or log line is inspected
- **THEN** it contains no card number, bank detail, payer name, or payer contact detail

#### Scenario: Provider references stay out of traces

- **WHEN** a payment operation is traced
- **THEN** span attributes may carry the plan and amount and SHALL NOT carry the provider reference

### Requirement: Provider plans are provisioned from the catalog by an explicit command

The workspace SHALL provide a command that creates or updates the provider's plans from the catalog
and reports the resulting provider identifiers for configuration. It SHALL be idempotent, and it
SHALL NOT run as a side effect of application startup or deployment.

Provider plan identifiers SHALL be runtime configuration, never catalog data.

#### Scenario: Running the command twice is safe

- **WHEN** the provisioning command runs a second time with an unchanged catalog
- **THEN** no duplicate plan is created and the same identifiers are reported

#### Scenario: A price change is pushed to the provider

- **WHEN** a plan's catalog price changes and the command runs
- **THEN** the provider's plan is updated to the catalog price

#### Scenario: Startup provisions nothing

- **WHEN** the API starts
- **THEN** no plan or product is created at the provider
