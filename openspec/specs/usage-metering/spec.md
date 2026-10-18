# usage-metering Specification

## Purpose

TBD - created by archiving change usage-metering-billing. Update Purpose after archive.

## Requirements

### Requirement: Per-plan run cap enforced atomically at run creation

The `UsageMeter.reserve` SHALL enforce the caller's per-plan monthly run cap within a single
atomic operation over the user's usage counter, so two concurrent creates by a user at their
limit cannot both succeed. `reserve` SHALL refuse (return no reservation) when the user is at or
above their plan limit **and holds no purchased credit**, and no run or LLM call proceeds on
refusal.

When the plan allowance is exhausted and the user holds at least one purchased credit, `reserve`
SHALL consume one credit and succeed. Allowance SHALL be consumed before credits. The allowance
check and the credit fallback SHALL occur in the **same** atomic operation, so a user at their cap
holding one credit cannot spend it twice.

A reservation SHALL record which source it drew from.

#### Scenario: Runs are allowed up to the plan limit

- **WHEN** a user on a plan with limit N reserves N times in a period
- **THEN** all N reservations succeed

#### Scenario: The run over the limit is refused

- **WHEN** the same user attempts an (N+1)th reservation in the same period and holds no credits
- **THEN** `reserve` returns no reservation and `POST /runs` responds with a quota error and
  makes no LLM call

#### Scenario: A credit covers the run past the allowance

- **WHEN** a user at their plan limit holding one credit reserves
- **THEN** the reservation succeeds, the credit balance decreases by one, and the reservation
  records that it drew from credit

#### Scenario: Allowance is spent before credits

- **WHEN** a user with allowance remaining and a credit balance reserves
- **THEN** the allowance is consumed and the credit balance is unchanged

#### Scenario: One credit cannot be spent twice

- **WHEN** two concurrent reservations are made by a user at their cap holding exactly one credit
- **THEN** exactly one succeeds

### Requirement: Released reservations refund quota

When a run fails before completing, `release` SHALL return the reserved unit to the source it was
drawn from — the period allowance or the credit balance (never dropping either below zero) — so a
failed run does not consume the user's cap or their purchased credit.

#### Scenario: A released reservation frees a slot

- **WHEN** a user at their limit has an allowance-drawn reservation released
- **THEN** a subsequent reserve in the same period succeeds

#### Scenario: A released credit returns to the balance

- **WHEN** a credit-drawn reservation is released
- **THEN** the credit balance returns to its value before the reservation, and the period allowance
  is unchanged

### Requirement: Usage resets each period

Usage SHALL be counted per calendar month and SHALL reset when the month changes, so a user's
cap refreshes each period without manual intervention.

Purchased credits SHALL NOT expire and SHALL survive the period roll unchanged.

#### Scenario: A new month resets the count

- **WHEN** the usage period rolls from one month to the next
- **THEN** the user's counted usage for the new period starts at zero

#### Scenario: Credits survive the period roll

- **WHEN** the usage period rolls with a non-zero credit balance
- **THEN** the credit balance is unchanged in the new period

### Requirement: The enforced plan is derived from the subscription record

The plan the meter enforces SHALL be derived from the account's subscription record rather than
held authoritatively on the per-period usage counter, so a period roll cannot change or lose a
plan. An account with no active subscription SHALL be enforced on the free plan.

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
subscription exists, its status, the current period end, and whether cancellation is pending —
scoped to the caller.

When the recorded subscription is past its current period end, the API SHALL re-read it from the
provider before answering, so a missed provider notification does not leave a stale entitlement
visible indefinitely.

#### Scenario: Credits are visible to the owner

- **WHEN** an authenticated user calls `GET /usage`
- **THEN** the response includes their credit balance alongside plan, limit, used, and remaining

#### Scenario: Subscription state is visible to the owner

- **WHEN** an authenticated user with a subscription calls `GET /usage`
- **THEN** the response includes its status, period end, and pending-cancellation flag

#### Scenario: A stale subscription is reconciled on read

- **WHEN** the stored subscription's period end has passed
- **THEN** the provider is consulted and the answer reflects the provider's current state

### Requirement: Translations draw their own monthly allowance

A translation that calls the model SHALL reserve one unit of a `translation` allowance (Free 5, Starter 50, Pro 200 per month), independent of the tailoring and career-record allowances and never drawing credits. A failed translation SHALL be refunded. The usage view SHALL report the translation allowance.

#### Scenario: The allowance is spent

- **WHEN** the owner has used every translation this month and chooses a language not saved for the current content
- **THEN** the response is 402 `quota_exceeded` with `allowance: translations`, and nothing is translated

#### Scenario: A saved version needs no allowance

- **WHEN** the allowance is spent and the owner chooses a saved, current version
- **THEN** the switch succeeds
