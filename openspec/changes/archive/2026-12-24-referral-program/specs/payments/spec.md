## MODIFIED Requirements

### Requirement: Applying a payment event is idempotent

Each payment event SHALL be applied at most once, identified by its stable event identifier and
recorded in the same atomic operation that applies its effect. A repeat of an already-applied event
SHALL change no state and SHALL report success, because a provider retries any non-success response.

Everything a payment causes SHALL be written in that same atomic operation: the purchase, the
subscription, the usage counter, and, for a referred account, the commission the payment earns and
the referral's first-payment date. A refund SHALL reverse the commission of the purchase it refunds
in the same operation.

#### Scenario: A redelivered event is applied once

- **WHEN** the same payment event is delivered more than once
- **THEN** its effect is applied exactly once and every delivery reports success

#### Scenario: A credit purchase redelivered does not double-credit

- **WHEN** a credits-purchased event for one purchase is delivered twice
- **THEN** the account's credit balance increases by the purchased amount once

#### Scenario: A commission is written with its purchase

- **WHEN** a payment by a referred account is applied
- **THEN** the purchase and its commission are recorded together, or neither is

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

For a referred account's discounted checkout, the expected amounts SHALL be the catalog's less the
referral discount for the item and tier: a credit total less the discount, and, for a subscription, a
first cycle at the discounted billed amount followed by cycles at the catalog billed amount. A request
SHALL NOT be able to name a discount; the server decides whether one applies and at which tier.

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

#### Scenario: A referral plan whose first cycle is mispriced is refused

- **WHEN** a discounted subscription checkout is started and the provider's first-cycle price
  differs from the discounted catalog amount
- **THEN** the checkout is refused and the buyer is not sent to approve it

### Requirement: Provider plans are provisioned from the catalog by an explicit command

The workspace SHALL provide a command that creates or updates the provider's plans from the catalog
and reports the resulting provider identifiers for configuration. It SHALL be idempotent, and it
SHALL NOT run as a side effect of application startup or deployment.

The command SHALL provision **one provider plan per sellable plan and billing term**, since a
provider plan carries its own billing interval and amount, and **one referral plan per sellable plan
and term for each discount tier (full and half)** whose first cycle is at that tier's discounted
amount and whose later cycles are at the catalog amount. It SHALL NOT provision a plan the catalog has retired from sale, and SHALL NOT delete or
deactivate an already-provisioned plan that existing subscribers are billed against — a
grandfathered subscription must keep renewing.

Provider plan identifiers SHALL be runtime configuration, never catalog data, and the mapping SHALL
be keyed by **plan and term**, with referral plans keyed by plan, term and tier (`:referral`, `:referral:half`). A
term whose referral plan for a tier is not configured SHALL be sold without a discount at that tier.

#### Scenario: Running the command twice is safe

- **WHEN** the provisioning command runs a second time with an unchanged catalog
- **THEN** no duplicate plan is created and the same identifiers are reported

#### Scenario: A price change is pushed to the provider

- **WHEN** a plan's catalog price changes and the command runs
- **THEN** the provider's plan is updated to the catalog price

#### Scenario: Every sellable term is provisioned

- **WHEN** the command runs for a plan defining several terms
- **THEN** a provider plan and a full and a half referral plan exist for each of that plan's terms

#### Scenario: A retired plan is left alone, not torn down

- **WHEN** the command runs while a retired plan still has subscribers
- **THEN** no new provider plan is created for it and its existing provider plan is not deactivated

#### Scenario: Startup provisions nothing

- **WHEN** the API starts
- **THEN** no plan or product is created at the provider
