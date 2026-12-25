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

Starting a checkout SHALL yield both a reference the buyer can complete against **in the product's
own page** and a URL that completes the same checkout on the provider's site. Neither route SHALL
be the only one available, and the two SHALL describe the same checkout, so a buyer who begins on
one and finishes on the other is not charged twice.

The in-page reference SHALL be a neutral field. It SHALL NOT be named after a provider's object,
carry a provider's identifier format as part of its contract, or require the caller to know which
provider produced it.

#### Scenario: The domain layer names no provider

- **WHEN** the payment port and its types are inspected
- **THEN** they contain no provider name, provider event name, or provider SDK import

#### Scenario: A second provider is an adapter

- **WHEN** a different provider is introduced
- **THEN** it is added as an implementation of the same port with no change to the port, the domain
  event model, or the use-case that applies events

#### Scenario: A started checkout offers both routes

- **WHEN** a checkout is started
- **THEN** the result carries a reference for completion in the product's page and a URL for
  completion on the provider's site

#### Scenario: The two routes are one checkout

- **WHEN** a buyer begins a checkout in the page and completes it on the provider's site
- **THEN** the outcome resolves to a single purchase and the account is charged once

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

Starting a checkout SHALL compare the provider's price for the entry being bought against the
catalog's price for that entry, and SHALL refuse rather than send the buyer to approve a charge the
product did not advertise.

For a subscription the comparison SHALL be against **the selected term's billed amount over that
term's interval**, not against a per-month figure — an annual plan compared against a monthly price
would mismatch on every attempt and refuse every legitimate purchase.

For a credit purchase the comparison SHALL be against **the catalog's unit price multiplied by the
requested quantity**. The amount SHALL be computed server-side from the catalog; a total supplied
by the client SHALL NOT be used, even when it agrees.

#### Scenario: A mismatched price refuses the checkout

- **WHEN** the provider's price for an entry differs from the catalog's
- **THEN** the checkout is refused and the buyer is not sent to approve it

#### Scenario: A term is compared against its own billed amount

- **WHEN** a checkout is started for a plan on a multi-month term
- **THEN** the comparison is against that term's billed amount and interval

#### Scenario: A credit total is computed, not accepted

- **WHEN** a credit checkout is started with a quantity
- **THEN** the amount is computed from the catalog's unit price and that quantity, and any
  client-supplied total is ignored

#### Scenario: A retired plan cannot be checked out

- **WHEN** a checkout is attempted for a plan the catalog has retired from sale
- **THEN** it is refused

### Requirement: Subscription state is recorded and owner-scoped

A `SubscriptionStore` port SHALL persist, per account, the plan, **the billing term**, the
provider, the provider's subscription reference, the status, the current period end, and whether
cancellation is pending. It SHALL be readable and writable only for the owning account.

The recorded subscription SHALL be the source of truth for the plan the meter enforces. The
**term** SHALL NOT affect what the meter enforces; it records how the account pays, so the account
screen can state the amount actually billed and the interval it recurs on.

A record written before terms existed SHALL be read as the plan's monthly term, which is what it
is, and SHALL NOT require a migration.

#### Scenario: Activation records the subscription

- **WHEN** a subscription-activated event is applied
- **THEN** the account's subscription record holds that plan, its term, the provider reference, an
  active status, and the period end

#### Scenario: Another account's subscription is not readable

- **WHEN** a caller requests subscription state
- **THEN** only their own account's record is returned

#### Scenario: The term does not change enforcement

- **WHEN** an account holds a plan on any of its terms
- **THEN** the meter enforces that plan's allowance, unchanged by the term

#### Scenario: A record without a term reads as monthly

- **WHEN** a subscription recorded before terms existed is read
- **THEN** it reads as the plan's monthly term and no migration is required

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
provider's reference, the status, and the time. What was bought SHALL identify the plan **and
term** for a subscription, and the **quantity** for a credit purchase, so a purchase history line
can state what the buyer actually received.

The system SHALL NOT receive, store, or log any payment instrument data, payer name, or payer
contact detail. Provider references SHALL NOT be attached to observability spans.

#### Scenario: A purchase is recorded

- **WHEN** a purchase completes
- **THEN** a record exists holding the account, what was bought, the amount, the provider
  reference, and the time

#### Scenario: A credit purchase records its quantity

- **WHEN** a credit purchase completes
- **THEN** the record states how many credits were bought

#### Scenario: A subscription purchase records its term

- **WHEN** a subscription purchase completes
- **THEN** the record states the plan and the term bought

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

The command SHALL provision **one provider plan per sellable plan and billing term**, since a
provider plan carries its own billing interval and amount. It SHALL NOT provision a plan the
catalog has retired from sale, and SHALL NOT delete or deactivate an already-provisioned plan that
existing subscribers are billed against — a grandfathered subscription must keep renewing.

Provider plan identifiers SHALL be runtime configuration, never catalog data, and the mapping SHALL
be keyed by **plan and term**.

#### Scenario: Running the command twice is safe

- **WHEN** the provisioning command runs a second time with an unchanged catalog
- **THEN** no duplicate plan is created and the same identifiers are reported

#### Scenario: A price change is pushed to the provider

- **WHEN** a plan's catalog price changes and the command runs
- **THEN** the provider's plan is updated to the catalog price

#### Scenario: Every sellable term is provisioned

- **WHEN** the command runs for a plan defining several terms
- **THEN** a provider plan exists for each of that plan's terms

#### Scenario: A retired plan is left alone, not torn down

- **WHEN** the command runs while a retired plan still has subscribers
- **THEN** no new provider plan is created for it and its existing provider plan is not deactivated

#### Scenario: Startup provisions nothing

- **WHEN** the API starts
- **THEN** no plan or product is created at the provider

### Requirement: Card details are entered only in provider-hosted frames

Where the product presents card entry within its own pages, the fields SHALL be documents served
by the payment provider and embedded as frames. The product SHALL render only their containers.

The product SHALL NOT define an input for a primary account number, expiry date, or security code,
SHALL NOT read such a value from the document, and SHALL NOT transmit, store, or log one. No
primary account number, expiry, security code, payer name, or payer contact detail SHALL enter the
product's markup, its network requests, its logs, or its observability spans.

Card fields SHALL be presented only for item shapes the provider can complete with them. Where a
shape cannot be paid by card in the page — a recurring charge, for a provider whose card fields
create only one-time orders — the product SHALL present the provider's own control for that shape
rather than card fields that would fail on submission.

The account identifier SHALL remain the only account data the product sends to the provider.

#### Scenario: The product defines no card input

- **WHEN** the checkout page's markup and source are inspected
- **THEN** they contain no input for a card number, expiry, or security code, and no handler that
  reads one

#### Scenario: Card data does not reach the product

- **WHEN** a buyer completes a card payment in the page
- **THEN** no request the product issues, and no line it logs or traces, contains a card number,
  expiry, security code, payer name, or payer contact detail

#### Scenario: An alternative provider route is offered

- **WHEN** the payment step is presented
- **THEN** the provider's own branded payment control is available in addition to the card fields

#### Scenario: Every item shape is payable

- **WHEN** the selection is a subscription, a one-time credit purchase, or an on-demand quantity
- **THEN** at least one in-page route can complete it, and the buyer is not sent to a redirect to
  finish an ordinary purchase

#### Scenario: A one-time purchase is payable by card without leaving the page

- **WHEN** the selection is a one-time credit or on-demand purchase
- **THEN** the provider-hosted card fields can complete it

#### Scenario: A recurring purchase is payable by the provider's control

- **WHEN** the selection is a subscription
- **THEN** the provider's branded control can complete it, and the product SHALL NOT present card
  fields that cannot

### Requirement: In-page completion grants nothing on its own

A completion signal produced in the buyer's browser SHALL NOT grant a plan, add credits, or change
a recorded entitlement. Entitlement SHALL change only through a payment event obtained from the
provider by the server and normalized into the closed domain event set.

#### Scenario: A browser-reported completion is not authority

- **WHEN** the page reports that an in-page payment completed
- **THEN** entitlement changes only once the corresponding verified provider event has been applied

#### Scenario: A forged completion changes nothing

- **WHEN** a completion signal is submitted that no provider event corresponds to
- **THEN** no plan, credit balance, subscription record, or purchase record changes
