# user-preferences Specification

## Purpose

TBD - created by archiving change web-app-shell. Update Purpose after archive.

## Requirements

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

### Requirement: Appearance preference control

The Preferences screen SHALL provide a control to choose the appearance preference — Light,
System, or Dark — bound to the theme controller, and the choice SHALL take effect immediately and
persist across reloads.

#### Scenario: Changing appearance applies and persists

- **WHEN** the user selects a different appearance option in Preferences
- **THEN** the app theme updates immediately and the choice persists on reload

### Requirement: Session control

The Preferences screen SHALL provide a sign-out action that ends the session and returns to the
signed-out entry.

#### Scenario: Sign out from Preferences

- **WHEN** the user signs out from Preferences
- **THEN** the session ends and the app returns to the signed-out entry

### Requirement: Delete-account affordance routes to the deletion capability

The Preferences screen SHALL present a clearly separated, danger-styled entry point to delete the
account. This entry point SHALL route to the account-deletion capability when available and SHALL
NOT itself perform any deletion; when that capability is not yet available it SHALL be presented
as unavailable rather than silently doing nothing.

#### Scenario: Delete-account is signposted, not a silent no-op

- **WHEN** the user views the danger zone in Preferences
- **THEN** a delete-account affordance is shown that either routes to the deletion flow or is
  clearly marked as not yet available

#### Scenario: The affordance never deletes on its own

- **WHEN** the delete-account affordance is activated before the deletion capability exists
- **THEN** no deletion occurs and the user is informed it is not yet available

### Requirement: The user can edit their name from the account screen

The account screen SHALL let the signed-in user edit their first and last name and save them,
SHALL disable the save control until an edit differs from the loaded profile, and SHALL report the
outcome — success or failure — without navigating away. A successful save SHALL be reflected
immediately everywhere the app displays the user's name, without a reload.

#### Scenario: Saving a name reports success

- **WHEN** the user edits a name and saves
- **THEN** the update is submitted and a success message is shown

#### Scenario: Save is inert until something changes

- **WHEN** the profile card loads and nothing has been edited
- **THEN** the save control is disabled

#### Scenario: A failed save is reported and keeps the edit

- **WHEN** saving fails
- **THEN** an error is shown and the user's typed values remain in the form

#### Scenario: The saved name appears elsewhere immediately

- **WHEN** a name is saved successfully
- **THEN** the app's other displays of the user's name show the new value without a reload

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

### Requirement: The account screen shows purchase history

The account screen SHALL list the caller's completed purchases — what was bought, the amount, and
the date — scoped to the caller.

#### Scenario: Past purchases are listed

- **WHEN** a user with completed purchases opens the account screen
- **THEN** each purchase's item, amount, and date are shown

#### Scenario: No purchases reads as empty, not broken

- **WHEN** a user with no purchases opens the account screen
- **THEN** the history area states that there are no purchases yet

### Requirement: Time zone control

The Preferences section of Settings SHALL show the account's time zone, with its city, its current offset from UTC and the current time there. The owner SHALL be able to search the zones by city or name and choose one. The choice SHALL apply at once, without a reload, and if it cannot be saved the control SHALL say so and return to the saved zone.

#### Scenario: Changing the zone

- **WHEN** the owner searches for "Madrid" and chooses it
- **THEN** the control shows Madrid with its offset and current time, and the calendar shows its events at Madrid times

#### Scenario: The change is not saved

- **WHEN** saving the zone fails
- **THEN** the control shows the previous zone and says the change was not saved

### Requirement: The device's time zone is offered once

When the owner has never chosen a zone and the device's current offset differs from the account's, the Calendar SHALL offer to use the device's zone. Accepting SHALL save it, and declining SHALL save the current zone, so that the offer is not made again on any device. The app SHALL NOT change the zone without the owner's choice.

#### Scenario: An owner in Chicago

- **WHEN** an owner who has never chosen a zone opens the Calendar on a device set to Chicago
- **THEN** the page offers to use Chicago time, and accepting it moves every event to its Chicago time

#### Scenario: Keeping the default

- **WHEN** the owner declines the offer
- **THEN** times stay in Atlantic Standard Time and the offer does not return
