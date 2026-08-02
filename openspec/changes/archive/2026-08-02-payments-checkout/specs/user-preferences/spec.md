## MODIFIED Requirements

### Requirement: Preferences screen shows account and plan

The account screen SHALL display the signed-in user's account identity (email) and their plan with
remaining monthly quota, sourced from the profile and usage endpoints, scoped to the caller.

It SHALL additionally present the plan's **name, price, billing cadence, and what the plan
includes**, read from the plan catalog, and SHALL show quota as used against the plan's limit. The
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

## ADDED Requirements

### Requirement: The user can buy, change, and cancel from the account screen

The account screen SHALL let a signed-in user start a checkout for any purchasable plan other than
their current one, start a checkout for a one-time product, and cancel an active subscription.

Starting a checkout SHALL send the user to the provider's approval flow. On return, the screen
SHALL confirm the purchase and reflect the new entitlement without requiring a reload. A cancelled
or abandoned approval SHALL return the user to the account screen with nothing changed and no
error presented as a failure.

Cancelling SHALL require an explicit confirmation that states the date access ends.

#### Scenario: Upgrading starts a checkout

- **WHEN** the user chooses a plan other than their current one
- **THEN** they are sent to the provider's approval flow for that plan

#### Scenario: A completed purchase is reflected immediately

- **WHEN** the user returns from a completed approval
- **THEN** the purchase is confirmed and the new plan or credit balance is shown without a reload

#### Scenario: An abandoned checkout changes nothing

- **WHEN** the user cancels at the provider and returns
- **THEN** the account screen is unchanged and no failure is reported

#### Scenario: Cancelling states the end date before acting

- **WHEN** the user asks to cancel a subscription
- **THEN** a confirmation states the date the plan's allowance ends, and cancellation proceeds only
  on confirmation

#### Scenario: The current plan is not offered for purchase

- **WHEN** the plan options render
- **THEN** the caller's current plan is shown as current and is not purchasable

### Requirement: The account screen shows purchase history

The account screen SHALL list the caller's completed purchases — what was bought, the amount, and
the date — scoped to the caller.

#### Scenario: Past purchases are listed

- **WHEN** a user with completed purchases opens the account screen
- **THEN** each purchase's item, amount, and date are shown

#### Scenario: No purchases reads as empty, not broken

- **WHEN** a user with no purchases opens the account screen
- **THEN** the history area states that there are no purchases yet

## REMOVED Requirements

### Requirement: Billing controls state that payment is not connected

**Reason**: Payment is now connected. The requirement existed so the screen would not present
controls that did nothing; the controls now do something.

**Migration**: Replaced by "The user can buy, change, and cancel from the account screen" and the
credit/renewal additions to "Preferences screen shows account and plan" in this capability.
