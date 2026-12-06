## MODIFIED Requirements

### Requirement: Provider notifications are normalized into a closed domain event set

The adapter SHALL translate provider notifications into a closed set of domain payment events —
subscription activated, subscription cancelled, subscription ended, credits purchased, and payment
refunded — each carrying the account it belongs to and a stable event identifier.

A recognized notification that the product does not act on SHALL be accepted and reported as no
event, rather than treated as an error. A notification of a type the product acts on that cannot
be applied — it names a provider plan the configuration does not map, or carries no account
reference — SHALL be reported as a failure and never dropped silently. One naming an unknown plan
SHALL be refused so the provider redelivers it.

#### Scenario: A lifecycle notification becomes a domain event

- **WHEN** the provider notifies that a subscription became active
- **THEN** the adapter yields a subscription-activated domain event carrying the account, the plan,
  and the provider's subscription reference

#### Scenario: An unhandled notification type is not an error

- **WHEN** the provider sends a valid notification of a type the product does not act on
- **THEN** the request succeeds and no state changes

#### Scenario: An unmapped plan is reported and redelivered

- **WHEN** the provider sends a valid activation for a provider plan the configuration does not map
- **THEN** a failure is reported and the request is refused, so the provider delivers it again

### Requirement: Buyer return and provider notification converge on one state

The API SHALL expose a confirmation route that the application calls when the buyer returns from
the provider's approval flow, which SHALL read the current state from the provider and apply the
resulting event immediately, so an entitlement is granted without waiting for a notification.

A scheduled sweep SHALL re-read every subscription the provider may still bill, at least every six
hours, and apply its state and its completed payments, so a lost notification is recorded whether
or not the account is used. The sweep SHALL also report when the provider's notification setup is
missing a notification type the product acts on.

The confirmation path, the notification path and the sweep SHALL produce the same event identity
for the same underlying outcome, so whichever arrives second changes nothing.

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

#### Scenario: A renewal whose notification was lost is recorded

- **WHEN** a subscription renews at the provider and no notification arrives
- **THEN** the next sweep extends the period and records the payment as one purchase

#### Scenario: A record the provider does not know is reported

- **WHEN** the sweep meets a stored subscription the provider does not know, or says belongs to
  another account
- **THEN** a failure is reported for it on every sweep until the record is resolved

#### Scenario: A webhook gap is reported

- **WHEN** the registered webhook is not subscribed to a notification type the product acts on
- **THEN** the sweep reports a failure naming how many are missing
