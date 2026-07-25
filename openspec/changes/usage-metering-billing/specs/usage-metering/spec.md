## ADDED Requirements

### Requirement: Per-plan run cap enforced atomically at run creation

The `UsageMeter.reserve` SHALL enforce the caller's per-plan monthly run cap within a single
atomic operation over the user's usage counter, so two concurrent creates by a user at their
limit cannot both succeed. `reserve` SHALL refuse (return no reservation) when the user is at or
above their plan limit, and no run or LLM call proceeds on refusal.

#### Scenario: Runs are allowed up to the plan limit

- **WHEN** a user on a plan with limit N reserves N times in a period
- **THEN** all N reservations succeed

#### Scenario: The run over the limit is refused

- **WHEN** the same user attempts an (N+1)th reservation in the same period
- **THEN** `reserve` returns no reservation and `POST /runs` responds with a quota error and
  makes no LLM call

### Requirement: Released reservations refund quota

When a run fails before completing, `release` SHALL return the reserved unit to the user's
available quota (never dropping the counter below zero), so a failed run does not consume the
user's cap.

#### Scenario: A released reservation frees a slot

- **WHEN** a user at their limit has a reservation released
- **THEN** a subsequent reserve in the same period succeeds

### Requirement: Usage resets each period

Usage SHALL be counted per calendar month and SHALL reset when the month changes, so a user's
cap refreshes each period without manual intervention.

#### Scenario: A new month resets the count

- **WHEN** the usage period rolls from one month to the next
- **THEN** the user's counted usage for the new period starts at zero

### Requirement: Committed runs are reported for billing

On `commit`, the meter SHALL report the run to the billing provider through the `BillingPort`,
and a billing-report failure SHALL NOT fail the user's run.

#### Scenario: Commit reports usage without blocking the run

- **WHEN** a run is committed
- **THEN** usage is reported via the `BillingPort`, and if that report throws, the run still
  succeeds
