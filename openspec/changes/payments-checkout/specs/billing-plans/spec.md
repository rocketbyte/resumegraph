## MODIFIED Requirements

### Requirement: Plan catalog with per-plan run limits

`libs/core` SHALL define a plan catalog mapping each subscription plan id to a monthly run limit
**and to the display metadata the account screen needs — a plan name, a price, a billing cadence,
and the list of what the plan includes** — as data (changeable without code changes), and SHALL
infer the plan-id type from it. The run limit SHALL have exactly one definition, which the meter
and the display both read.

The catalog SHALL additionally define **one-time products**, each mapping a product id to a name, a
price, and the number of resume credits it grants. A one-time product SHALL NOT carry a billing
cadence or a monthly limit, and a subscription plan SHALL NOT grant credits.

The listed inclusions SHALL describe capabilities the product actually provides. A plan SHALL NOT
advertise an unlimited allowance when a cap is enforced, nor name a feature that does not exist.

Prices in the catalog are the amounts the product charges. A price SHALL NOT be published for a
plan or product that cannot be purchased, and the free plan SHALL be the absence of a subscription
rather than a zero-amount one.

#### Scenario: Plan limits are addressable

- **WHEN** the catalog is read for a known plan id
- **THEN** it yields that plan's monthly run limit

#### Scenario: Plan display metadata is addressable

- **WHEN** the catalog is read for a known plan id
- **THEN** it yields that plan's name, price, cadence, and inclusions

#### Scenario: The advertised allowance matches the enforced cap

- **WHEN** a plan's inclusions state a monthly resume allowance
- **THEN** that number is the same limit the meter enforces for the plan

#### Scenario: One-time products are addressable

- **WHEN** the catalog is read for a known one-time product id
- **THEN** it yields that product's name, price, and the number of credits it grants

#### Scenario: The free plan is not a purchasable subscription

- **WHEN** a checkout is attempted for the free plan
- **THEN** it is refused, because free is the absence of a subscription

## ADDED Requirements

### Requirement: Entitlement grants are data, held separately from advertised inclusions

Each subscription plan SHALL declare the entitlements it grants as a machine-readable set, separate
from the human-readable `includes` list. A grant SHALL be readable by any feature that gates on it.

A grant MAY be declared before the feature that reads it exists, so a pricing decision can be
recorded once. Such a grant SHALL NOT appear in the plan's `includes`, because `includes` is what
the product advertises and the product does not advertise what it cannot yet do.

#### Scenario: A plan's grants are addressable

- **WHEN** the catalog is read for a plan id
- **THEN** it yields the set of entitlements that plan grants

#### Scenario: An unimplemented grant is not advertised

- **WHEN** a plan grants an entitlement no shipped feature reads
- **THEN** that entitlement is absent from the plan's advertised inclusions

### Requirement: Provider plan identifiers are configuration, not catalog data

The plan catalog SHALL NOT contain any payment provider's plan, product, or price identifier. The
mapping from a catalog plan id to a provider plan identifier SHALL be runtime configuration
resolved by the payment adapter.

#### Scenario: The domain layer holds no provider identifier

- **WHEN** the plan catalog is inspected
- **THEN** it contains no provider plan, product, or price identifier

#### Scenario: Environments differ by configuration alone

- **WHEN** the same build runs against a test merchant account and a live one
- **THEN** only the configured provider plan identifiers differ, and the catalog is identical

## REMOVED Requirements

### Requirement: Billing port abstracts the provider

**Reason**: `BillingPort` reported metered usage — one meter event per completed run — which is a
usage-based billing model. The product sells monthly allowances and one-time credits in advance,
enforced by a cap before the spend, so there is no post-hoc usage to report. The port also never
executed: no provider key was configured in any environment, so the no-op implementation is what
ran everywhere and the adapter never issued a request.

**Migration**: Replaced by `PaymentPort` in the `payments` capability, which covers checkout,
confirmation, cancellation, and normalized provider notifications. `UsageMeter.commit`, whose only
behavior was to invoke `BillingPort.reportUsage`, is removed with it; `reserve` and `release`
already express the reservation lifecycle in full. The `stripe` dependency is removed.
