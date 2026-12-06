## MODIFIED Requirements

### Requirement: Purchases are recorded without payment instrument data

Every completed purchase SHALL be recorded with the account, what was bought, the amount, the
provider's reference, the status, and the time. What was bought SHALL identify the plan **and
term** for a subscription, and the **quantity** for a credit purchase, so a purchase history line
can state what the buyer actually received.

Purchased credits SHALL be permanent: they SHALL survive a cancellation, a subscription ending and
any plan change, and a later purchase SHALL add to them. A full refund or reversal SHALL take back
what the refunded payment bought: a credit purchase's credits (never below zero), or, for the
subscription payment that paid for the current period, the subscription itself — which SHALL end
at once, leaving the account on the free plan with its purchased credits, and which the provider
SHALL be told to stop billing until it confirms. A refund of an earlier period's payment SHALL leave
the subscription in force. A partial refund SHALL take nothing back.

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

#### Scenario: Purchased credits outlive the plan

- **WHEN** an account with purchased credits cancels its plan, the plan ends, and it buys a new
  plan and more credits
- **THEN** its credit balance is the sum of every credit purchase

#### Scenario: A refunded current payment ends the plan

- **WHEN** the subscription payment for the current period is fully refunded
- **THEN** the subscription ends, the account is on the free plan with its purchased credits, and
  the provider is told to stop billing it

#### Scenario: A refund of an earlier period leaves the plan

- **WHEN** a subscription payment for an earlier period is refunded
- **THEN** the subscription stays in force

#### Scenario: A partial refund takes nothing back

- **WHEN** a payment is partially refunded
- **THEN** no credits are removed and the subscription is unchanged

#### Scenario: No instrument data is held

- **WHEN** any payment record or log line is inspected
- **THEN** it contains no card number, bank detail, payer name, or payer contact detail

#### Scenario: Provider references stay out of traces

- **WHEN** a payment operation is traced
- **THEN** span attributes may carry the plan and amount and SHALL NOT carry the provider reference
