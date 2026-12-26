# user-preferences (delta)

## MODIFIED Requirements

### Requirement: Preferences screen shows account and plan

The account screen SHALL display the signed-in user's account identity (email) and their plan with
remaining monthly quota, sourced from the profile and usage endpoints, scoped to the caller.

It SHALL additionally present the plan's **name, price, billing cadence, and what the plan
includes**, read from the plan catalog, and SHALL show quota as used against the plan's limit,
with the day it returns. On a plan with unlimited work, the screen SHALL list what is unlimited beside
the quota, from the catalog. The
email SHALL be shown but SHALL NOT be editable on this screen, with the reason stated.

When the caller holds purchased credits, the screen SHALL show the balance and state that credits
are used after the monthly allowance and do not expire. When the caller holds a subscription, the
screen SHALL show its renewal date, and — if cancellation is pending — the date access ends.

#### Scenario: Account and plan are shown

- **WHEN** a signed-in user opens the account screen
- **THEN** their email and their plan with remaining quota are shown

#### Scenario: The plan card states price and inclusions

- **WHEN** the plan card renders for the caller's plan
- **THEN** it shows that plan's name, price, cadence, and the list of what it includes

#### Scenario: The email is displayed but not editable

- **WHEN** the profile card renders
- **THEN** the email is shown in a disabled control with the reason it cannot be changed here

#### Scenario: A credit balance is explained where it is shown

- **WHEN** the caller holds purchased credits
- **THEN** the balance is shown together with a statement that credits apply after the monthly
  allowance and do not expire

#### Scenario: A pending cancellation states when access ends

- **WHEN** the caller's subscription is pending cancellation
- **THEN** the plan card states the date the plan's allowance ends

#### Scenario: A Pro account reads its window

- **WHEN** a Pro account that has made 88 resumes this month opens the account screen
- **THEN** it shows 88 of 300 used, the day the 300 return, and that cover letters, translations, career profile
  additions, assessments and downloads are unlimited
