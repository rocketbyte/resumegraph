## MODIFIED Requirements

### Requirement: Provider notifications are normalized into a closed domain event set

The adapter SHALL translate provider notifications into a closed set of domain payment events:

- subscription activated
- subscription payment received
- subscription payment failed
- subscription term change scheduled
- subscription cancelled
- subscription suspended
- subscription ended
- subscription synced
- credits purchased
- payment refunded

Each event SHALL carry the account it belongs to and a stable event identifier. Where a notification
carries a field the provider does not document as echoed, the adapter SHALL re-read the
authoritative provider object rather than trust it.

A recognized notification that the product does not act on SHALL be accepted and reported as no
event, rather than treated as an error.

#### Scenario: A lifecycle notification becomes a domain event

- **WHEN** the provider notifies that a subscription became active
- **THEN** the adapter yields a subscription-activated domain event carrying the account, the plan,
  and the provider's subscription reference

#### Scenario: A renewal becomes a payment received

- **WHEN** the provider notifies that a subscription payment completed
- **THEN** the adapter yields a payment-received event carrying the account, the subscription, the
  amount charged, the payment reference, and the new period end

#### Scenario: A refund resolves to the purchase it reverses

- **WHEN** the provider notifies that a one-time payment was refunded or reversed
- **THEN** the event names the original payment's reference, not the refund's own

#### Scenario: An unhandled notification type is not an error

- **WHEN** the provider sends a valid notification of a type the product does not act on
- **THEN** the request succeeds and no state changes

### Requirement: Cancellation preserves the paid period

Cancelling a subscription SHALL request cancellation at the provider and apply the same
subscription-cancelled event the provider's notification yields, so the two converge. It SHALL
leave the plan and its allowance in force until the paid period ends. A pending term switch SHALL be
discarded. When the period ends, the account SHALL fall back to the free plan.

#### Scenario: A cancelled plan keeps working until the period ends

- **WHEN** an account cancels mid-period
- **THEN** its plan and allowance are unchanged, and the account is shown as ending at the period end

#### Scenario: The cancellation notification changes nothing further

- **WHEN** the provider's cancellation notification arrives after the owner cancelled in the app
- **THEN** it is recognized as already applied

#### Scenario: An ended subscription falls back to free

- **WHEN** a subscription-ended event is applied
- **THEN** the account's enforced plan becomes the free plan

## ADDED Requirements

### Requirement: Purchases are recorded from payments

A purchase SHALL be recorded when money moves: a captured one-time payment, or a subscription
payment. It SHALL be keyed by the provider's payment reference, and a payment already recorded
SHALL NOT be recorded again. An activation alone SHALL NOT record a purchase.

On the buyer's return, confirmation SHALL yield every fact the provider reports for the approval:
the activation and any payment already completed. Each fact SHALL be owner-checked before anything
is applied.

#### Scenario: Return and notification record one purchase

- **WHEN** the buyer's return and the provider's payment notification both report the first payment
- **THEN** exactly one purchase is recorded

#### Scenario: A renewal is a purchase

- **WHEN** a subscription renews
- **THEN** a purchase is recorded at the amount charged, and the period end advances

### Requirement: A subscription's billing term is changed by a scheduled revision

Changing an active subscription's term SHALL revise the existing provider subscription onto the
provider plan for the new term. It SHALL NOT create a second subscription. The request SHALL be
refused when:

- the caller holds no active subscription,
- the subscription is pending cancellation or past due,
- the plan was granted by hand rather than bought,
- the plan does not offer the term, or
- the term is the one already held with no switch pending.

A plan granted by hand SHALL NOT be sent to a provider, for a switch or a cancellation.

Before revising, the provider plan's price SHALL be checked against the catalog. A mismatch SHALL
refuse the switch exactly as it refuses a checkout.

Once the provider confirms the revision, the subscription SHALL record the new term as **pending**,
effective at the current period end. The billed term SHALL change only when a payment for the new
term is received. Nothing SHALL be charged when switching.

Asking for the held term while a switch is pending SHALL revise back onto the held plan and clear
the pending term.

#### Scenario: A switch revises the existing subscription

- **WHEN** a monthly subscriber switches to quarterly
- **THEN** the provider subscription is revised onto the quarterly provider plan, and no new
  subscription is created

#### Scenario: The switch is pending until the renewal

- **WHEN** the revision is confirmed mid-period
- **THEN** the subscription still reports monthly as its term, reports quarterly as pending from the
  period end, and records no purchase

#### Scenario: The renewal applies the switch

- **WHEN** the next payment arrives at the quarterly amount
- **THEN** the term becomes quarterly, the pending term is cleared, and a purchase is recorded at
  that amount

#### Scenario: A pending switch can be undone

- **WHEN** a subscriber with a pending switch asks for the term they hold
- **THEN** the subscription is revised back and the pending term is cleared

#### Scenario: A hand-granted plan is not sent to the provider

- **WHEN** a caller holding a plan granted by hand asks to switch term or to cancel
- **THEN** the request is refused and the provider is not called

#### Scenario: A drifted provider price refuses the switch

- **WHEN** the target provider plan's price differs from the catalog's price for that term
- **THEN** the switch is refused with both figures and nothing is revised
