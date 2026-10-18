## MODIFIED Requirements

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
