## MODIFIED Requirements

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

## ADDED Requirements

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
