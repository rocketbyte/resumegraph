## MODIFIED Requirements

### Requirement: The enforced plan is derived from the subscription record

The plan the meter enforces SHALL be derived from the account's subscription record, by the
lifecycle's entitlement rule, rather than held authoritatively on the per-period usage counter. A
period roll therefore cannot change or lose a plan. An account with no subscription, or with one
the rule does not entitle, SHALL be enforced on the free plan.

The reserve decision SHALL be the one `libs/core` defines, so the interface's availability and the
meter agree.

#### Scenario: An active subscription raises the enforced cap

- **WHEN** an account holds an active subscription for a plan
- **THEN** the meter enforces that plan's limit

#### Scenario: No subscription means the free plan

- **WHEN** an account holds no active subscription
- **THEN** the meter enforces the free plan's limit

#### Scenario: A period roll preserves the plan

- **WHEN** the usage period rolls for an account with an active subscription
- **THEN** the enforced plan is unchanged

### Requirement: The usage view reports credits and subscription state

`GET /usage` SHALL additionally return the caller's purchased credit balance and, when a
subscription exists, its lifecycle view, scoped to the caller.

When the recorded subscription is past its current period end, the API SHALL read a snapshot of it
from the provider and apply it before answering, so a missed notification does not leave a stale
entitlement visible indefinitely. It SHALL do so at most once per account in a bounded interval. A
provider outage SHALL NOT fail the view.

#### Scenario: Credits are visible to the owner

- **WHEN** an authenticated user calls `GET /usage`
- **THEN** the response includes their credit balance alongside plan, limit, used, and remaining

#### Scenario: Subscription state is visible to the owner

- **WHEN** an authenticated user with a subscription calls `GET /usage`
- **THEN** the response includes its status, term, pending term, period end, and pending-cancellation
  flag

#### Scenario: A missed renewal is reconciled on read

- **WHEN** the stored period end has passed and the provider reports the subscription renewed
- **THEN** the view reflects the provider's new period end

#### Scenario: Reconciliation is throttled

- **WHEN** the view is read repeatedly while the provider still reports a past period end
- **THEN** the provider is consulted at most once in the interval
