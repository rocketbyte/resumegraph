## MODIFIED Requirements

### Requirement: Plan catalog with per-plan run limits

`libs/core` SHALL define a plan catalog mapping each plan id (`free`, `pro`) to a monthly run
limit **and to the display metadata the account screen needs — a plan name, a price, a billing
cadence, and the list of what the plan includes** — as data (changeable without code changes), and
SHALL infer the plan-id type from it. The run limit SHALL have exactly one definition, which the
meter and the display both read.

The listed inclusions SHALL describe capabilities the product actually provides. A plan SHALL NOT
advertise an unlimited allowance when a cap is enforced, nor name a feature that does not exist.

Prices in the catalog are **display data**: publishing a price SHALL NOT imply that any charge,
subscription, or payment method exists.

#### Scenario: Plan limits are addressable

- **WHEN** the catalog is read for a known plan id
- **THEN** it yields that plan's monthly run limit

#### Scenario: Plan display metadata is addressable

- **WHEN** the catalog is read for a known plan id
- **THEN** it yields that plan's name, price, cadence, and inclusions

#### Scenario: The advertised allowance matches the enforced cap

- **WHEN** a plan's inclusions state a monthly resume allowance
- **THEN** that number is the same limit the meter enforces for the plan
