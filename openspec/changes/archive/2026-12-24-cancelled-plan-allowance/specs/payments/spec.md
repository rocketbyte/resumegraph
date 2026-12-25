## MODIFIED Requirements

### Requirement: Cancellation preserves the paid period

Cancelling a subscription SHALL request cancellation at the provider, mark the record as pending
cancellation and record when it was cancelled. The plan SHALL stay in force until the paid period
ends, but its monthly allowance SHALL NOT renew: what is left of the allowance in the calendar month
it was cancelled in can be used, and from the next month only purchased credits are drawn. When the
paid period ends, or the subscription ends, the account SHALL fall back to the free plan.

#### Scenario: A cancelled plan keeps working until the period ends

- **WHEN** an account cancels mid-period
- **THEN** its plan and what is left of this month's allowance are unchanged, and the account is
  shown as ending at the period end

#### Scenario: A cancelled plan's allowance does not renew

- **WHEN** a calendar month begins after the month a subscription was cancelled in, before its
  paid period ends
- **THEN** the plan's allowance is not renewed, the usage view shows none remaining, and purchased
  credits can still be spent

#### Scenario: An ended subscription falls back to free

- **WHEN** a subscription-ended event is applied
- **THEN** the account's enforced plan becomes the free plan
