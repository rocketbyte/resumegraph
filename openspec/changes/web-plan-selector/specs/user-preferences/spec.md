## MODIFIED Requirements

### Requirement: The user can buy, change, and cancel from the account screen

The account screen SHALL let a signed-in user reach the purchase of any plan or one-time product,
and SHALL let them cancel an active subscription.

The account screen SHALL NOT present its own list of the catalog. It SHALL instead offer a control
that opens the app's single plan selection surface, so that the catalog is presented in one shape
in one place. The account screen retains what is account state rather than catalog content: the
current plan card, the quota, the credit balance, renewal or wind-down, cancellation, and history.

Starting a checkout SHALL send the user to the provider's approval flow. On return, the screen
SHALL confirm the purchase and reflect the new entitlement without requiring a reload. A cancelled
or abandoned approval SHALL return the user to the account screen with nothing changed and no
error presented as a failure.

Cancelling SHALL require an explicit confirmation that states the date access ends.

#### Scenario: Changing plan opens the shared surface

- **WHEN** the user chooses to change their plan from the account screen
- **THEN** the app's plan selection surface is presented

#### Scenario: The account screen lists no catalog of its own

- **WHEN** the account screen renders
- **THEN** it presents the caller's current plan and no separate list of purchasable plans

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
