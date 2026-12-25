## MODIFIED Requirements

### Requirement: Usage resets each period

Usage SHALL be counted per calendar month and SHALL reset when the month changes, so a user's
cap refreshes each period without manual intervention. A cancelled plan's allowance SHALL NOT
refresh: after the calendar month it was cancelled in, the plan's allowance is spent and only
purchased credits can be drawn.

Purchased credits SHALL NOT expire and SHALL survive the period roll unchanged.

#### Scenario: A new month resets the count

- **WHEN** the usage period rolls from one month to the next
- **THEN** the user's counted usage for the new period starts at zero

#### Scenario: A cancelled plan does not refresh

- **WHEN** the usage period rolls after the month a subscription was cancelled in
- **THEN** the plan's allowance is not available, and a reservation is drawn from purchased credits
  or refused

#### Scenario: Credits survive the period roll

- **WHEN** the usage period rolls with a non-zero credit balance
- **THEN** the credit balance is unchanged in the new period

### Requirement: The enforced plan is derived from the subscription record

The plan the meter enforces SHALL be derived from the account's subscription record rather than
held authoritatively on the per-period usage counter, so a period roll cannot change or lose a
plan. An account with no active subscription SHALL be enforced on the free plan. A cancelled record
SHALL grant its plan only while it has a readable period end in the future. An active or past-due
record that is more than 16 days past its period end with no renewal recorded SHALL be enforced on
the free plan, unless the plan was granted by hand. Before enforcing a record that is past its
period end, the meter SHALL re-read it from the provider.

#### Scenario: An active subscription raises the enforced cap

- **WHEN** an account holds an active subscription for a plan
- **THEN** the meter enforces that plan's limit

#### Scenario: No subscription means the free plan

- **WHEN** an account holds no active subscription
- **THEN** the meter enforces the free plan's limit

#### Scenario: A period roll preserves the plan

- **WHEN** the usage period rolls for an account with an active subscription
- **THEN** the enforced plan is unchanged

#### Scenario: A cancelled record with no period end is free

- **WHEN** a cancelled subscription record has no readable period end
- **THEN** the meter enforces the free plan

#### Scenario: A lost renewal does not keep a plan forever

- **WHEN** an active record is more than 16 days past its period end and the provider reports no
  renewal
- **THEN** the meter enforces the free plan

### Requirement: The usage view reports credits and subscription state

`GET /usage` SHALL additionally return the caller's purchased credit balance and, when a
subscription exists, its status, the current period end, and whether cancellation is pending —
scoped to the caller. It SHALL say whether the allowance renews next month (`renews`), and, once a
cancelled plan's allowance is over, SHALL report it (`allowance_ended`) with no allowance remaining.

When the recorded subscription is past its current period end, the API SHALL re-read it from the
provider before answering, so a missed provider notification does not leave a stale entitlement
visible indefinitely.

#### Scenario: Credits are visible to the owner

- **WHEN** an authenticated user calls `GET /usage`
- **THEN** the response includes their credit balance alongside plan, limit, used, and remaining

#### Scenario: Subscription state is visible to the owner

- **WHEN** an authenticated user with a subscription calls `GET /usage`
- **THEN** the response includes its status, period end, and pending-cancellation flag

#### Scenario: A cancelled plan says it does not renew

- **WHEN** an account with a cancelled subscription calls `GET /usage`
- **THEN** the response says the allowance does not renew, and after the cancellation month that
  none remains

#### Scenario: A stale subscription is reconciled on read

- **WHEN** the stored subscription's period end has passed
- **THEN** the provider is consulted and the answer reflects the provider's current state
