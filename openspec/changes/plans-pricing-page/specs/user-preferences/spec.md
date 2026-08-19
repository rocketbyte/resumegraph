## MODIFIED Requirements

### Requirement: The user can buy, change, and cancel from the account screen

The account screen SHALL let a signed-in user reach the purchase of any plan or credit purchase,
and SHALL let them cancel an active subscription.

The account screen SHALL NOT present its own list of the catalog. It SHALL instead offer a control
that navigates to the app's **plan selection page**, so that the catalog is presented in one shape
in one place. The account screen retains what is account state rather than catalog content: the
current plan card, the quota, the credit balance, renewal or wind-down, cancellation, and history.

Where the caller holds a subscription, the account screen SHALL state **the term they are on** —
the amount actually billed and the interval it recurs on — rather than only a per-month figure, so
what the screen says matches what their statement will say.

A caller holding a plan that has been **retired from sale** SHALL see it presented as their current
plan without being told it is unavailable or invalid; the screen SHALL NOT imply that a
grandfathered plan is a problem to be fixed.

Starting a checkout SHALL send the user to the provider's approval flow. On return, the screen
SHALL confirm the purchase and reflect the new entitlement without requiring a reload. A cancelled
or abandoned approval SHALL return the user to the account screen with nothing changed and no
error presented as a failure.

Cancelling SHALL require an explicit confirmation that states the date access ends.

#### Scenario: Changing plan opens the plan selection page

- **WHEN** the user chooses to change their plan from the account screen
- **THEN** they navigate to the app's plan selection page

#### Scenario: The account screen lists no catalog of its own

- **WHEN** the account screen renders
- **THEN** it presents the caller's current plan and no separate list of purchasable plans

#### Scenario: The billed amount and interval are stated

- **WHEN** a caller with a subscription views the account screen
- **THEN** it states the amount billed and how often, not only a per-month price

#### Scenario: A grandfathered plan is presented without alarm

- **WHEN** a caller holding a retired plan views the account screen
- **THEN** it is shown as their current plan, with no suggestion that it is invalid or must change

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

- **WHEN** the caller's current plan is presented
- **THEN** it is shown as current and is not purchasable
