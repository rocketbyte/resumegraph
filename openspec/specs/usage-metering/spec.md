# usage-metering Specification

## Purpose

TBD - created by archiving change usage-metering-billing. Update Purpose after archive.

## Requirements

### Requirement: Per-plan run cap enforced atomically at run creation

The `UsageMeter.reserve` SHALL enforce the caller's plan allowance — a monthly run cap on a paid
plan, a one-time grant on the free plan — within a single atomic operation over the user's usage
counter, so two concurrent creates by a user at their limit cannot both succeed. `reserve` SHALL
refuse (return no reservation) when the user is at or above their plan limit **and holds no
purchased credit**, and no run or LLM call proceeds on refusal.

When the plan allowance is exhausted and the user holds at least one purchased credit, `reserve`
SHALL consume one credit and succeed. Allowance SHALL be consumed before credits. The allowance
check and the credit fallback SHALL occur in the **same** atomic operation, so a user at their cap
holding one credit cannot spend it twice.

A reservation SHALL record which source it drew from: the monthly allowance, the one-time grant,
or credit.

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

#### Scenario: Free draws from the grant

- **WHEN** a user on the free plan reserves with grant remaining
- **THEN** the reservation succeeds and records that it drew from the grant

### Requirement: Released reservations refund quota

When a run fails before completing, `release` SHALL return the reserved unit to the source it was
drawn from — the period allowance, the one-time grant or the credit balance (never dropping any
below zero) — so a failed run does not consume the user's cap, their grant or their purchased
credit.

#### Scenario: A released reservation frees a slot

- **WHEN** a user at their limit has an allowance-drawn reservation released
- **THEN** a subsequent reserve in the same period succeeds

#### Scenario: A released credit returns to the balance

- **WHEN** a credit-drawn reservation is released
- **THEN** the credit balance returns to its value before the reservation, and the period allowance
  is unchanged

#### Scenario: A released grant returns to the grant

- **WHEN** a grant-drawn reservation is released, even after the account has changed plan
- **THEN** the grant is refunded and the monthly allowance is unchanged

### Requirement: Usage resets each period

Usage on a paid plan SHALL be counted per calendar month and SHALL reset when the month changes,
so a paid user's cap refreshes each period without manual intervention.

The free plan's allowances — tailoring runs, translations and career-record additions — SHALL be
a **one-time grant** per account. What the account has drawn from the grant SHALL be counted for
the life of the account and SHALL survive the period roll and every plan change, so the grant
never renews and a return to the free plan grants nothing new.

Purchased credits SHALL NOT expire and SHALL survive the period roll unchanged.

A usage record written before the grant was counted SHALL have its grant seeded from the current
period's usage when it belongs to a free account, and from zero otherwise.

#### Scenario: A new month resets the count

- **WHEN** the usage period rolls from one month to the next on a paid plan
- **THEN** the user's counted usage for the new period starts at zero

#### Scenario: The free grant does not renew

- **WHEN** a free user has used the whole grant and the period rolls
- **THEN** a reservation is still refused unless they hold a credit

#### Scenario: A downgrade grants nothing new

- **WHEN** a user who used the grant subscribes, and later returns to the free plan
- **THEN** nothing remains of the grant

#### Scenario: Existing free usage is kept

- **WHEN** a free account that used one tailoring this month is first read after this change
- **THEN** one tailoring of its grant counts as used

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

A translation that calls the model SHALL reserve one unit of a `translation` allowance (Free 2
once, Starter 50 per month, Pro with no monthly limit), independent of the tailoring and career-record allowances and never
drawing credits. A failed translation SHALL be refunded. The usage view SHALL report the
translation allowance. A translation on a plan with no monthly limit SHALL still be counted.

The allowance SHALL be read from the plan catalog, so that an account's allowance follows a catalog
change from its next usage period without a migration.

#### Scenario: The allowance is spent

- **WHEN** the owner has used every translation their plan allows and chooses a language not saved
  for the current content
- **THEN** the response is 402 `quota_exceeded` with `allowance: translations`, and nothing is
  translated

#### Scenario: Pro has no monthly limit

- **WHEN** a Pro account makes its hundred-and-first translation this month
- **THEN** it is translated, and the use is counted

#### Scenario: A saved version needs no allowance

- **WHEN** the allowance is spent and the owner chooses a saved, current version
- **THEN** the switch succeeds

#### Scenario: A catalog change reaches the meter

- **WHEN** a plan's translation allowance changes in the catalog
- **THEN** the meter enforces the new allowance and the usage view reports it

### Requirement: Assessments draw their own allowance

The system SHALL meter a graded skills assessment as the `assessment` operation, separate from every
other allowance. Free SHALL hold a one-time grant of three, kept across months and plan changes. Pro
and Starter SHALL be unlimited. Purchased credits SHALL NOT pay for an assessment.

#### Scenario: The grant is spent

- **WHEN** a free account has three graded assessments and holds purchased credits
- **THEN** a fourth is refused and the credit balance is unchanged

#### Scenario: A paid account

- **WHEN** a Pro account grades its hundredth assessment this month
- **THEN** it is scored

### Requirement: An assessment reservation is refunded and never drawn twice

The system SHALL release the reservation when grading fails. Resending an attempt that was already
graded SHALL NOT draw a second unit.

#### Scenario: Grading fails

- **WHEN** the assessment service fails while grading
- **THEN** the unit is refunded and the attempt can be resent

#### Scenario: An attempt is resent

- **WHEN** the same `attempt_id` is graded twice
- **THEN** one unit is drawn

### Requirement: The usage view reports the assessment allowance

The usage view SHALL report the limit, the used count and what remains. An unlimited plan SHALL
report a `null` limit and no remaining figure.

#### Scenario: Unlimited

- **WHEN** a Pro account reads its usage
- **THEN** the assessment limit is `null` and no remaining figure is present

### Requirement: Cover letters draw by plan, and a credit includes one

The system SHALL meter a generated cover letter as its own `cover_letter` operation, decided atomically. On a plan with
unlimited letters whose allowance is open, it SHALL succeed and be counted, and SHALL draw neither the resume
allowance nor a credit. The first letter written for a resume that a credit paid for SHALL succeed and draw
nothing. Otherwise it SHALL draw what a resume draws. A letter that fails SHALL return exactly what it drew,
including the letter a credit includes.

#### Scenario: Pro writes letters without using resumes

- **WHEN** a Pro account with 12 resumes left writes a cover letter
- **THEN** the letter is written and 12 resumes are still left

#### Scenario: Pro has used its resumes

- **WHEN** a Pro account has used its 300 resumes and holds no credits
- **THEN** another resume is refused and a cover letter is still written

#### Scenario: Other accounts pay for letters as before

- **WHEN** an account on Free writes a letter, or an account on credits alone writes a second letter for the
  same resume
- **THEN** one unit of its grant, or one credit, is used

#### Scenario: One credit buys a resume and its letter

- **WHEN** an account with one credit and no allowance makes a resume and then its cover letter
- **THEN** both are written, and one credit is used

#### Scenario: The included letter is given once

- **WHEN** two letters are requested at the same time for a resume that a credit paid for
- **THEN** one draws nothing and the other draws as any letter does

#### Scenario: A failed included letter

- **WHEN** the included letter fails to generate
- **THEN** the next letter for that resume still draws nothing

#### Scenario: A cancelled plan's allowance has ended

- **WHEN** a cancelled Pro account whose allowance has ended writes a letter for a resume no credit paid for
- **THEN** the letter is no longer unlimited and draws a credit, or is refused without one

### Requirement: The monthly resumes are a window the owner can see and spend at any pace

A paid plan's resumes SHALL be available in full from the first day of the calendar month, in UTC, or from
the day the plan starts, and SHALL be usable at any pace until the month ends. What is left SHALL NOT carry
over. The day the allowance returns SHALL be derived from the period the usage view reports.

#### Scenario: A busy weekend

- **WHEN** a Pro account makes 60 resumes in two days, within the hourly limit
- **THEN** all are made and 240 are left for the month

#### Scenario: A new month

- **WHEN** the month changes for a Pro account with 40 resumes left
- **THEN** it has 300, not 340

#### Scenario: Subscribing mid-month

- **WHEN** a free account starts Pro on the 20th
- **THEN** it can make 300 resumes before the month ends

### Requirement: Work without a monthly limit is counted and reported as such

Career profile additions on Pro SHALL have no monthly limit. Work with no monthly limit SHALL still
be counted for the period, and the usage view SHALL report its limit as `null` with the used count and
no remaining figure.

#### Scenario: A Pro account reads its usage

- **WHEN** a Pro account calls `GET /usage`
- **THEN** its resume limit is 300, its translation and career profile limits are `null`, and no
  remaining figure is present for them

#### Scenario: Additions past the former limit

- **WHEN** a Pro account makes its hundred-and-fifty-first career profile addition this month
- **THEN** it is accepted, subject only to the safety limits
