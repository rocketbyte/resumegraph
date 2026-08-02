## MODIFIED Requirements

### Requirement: Preferences screen shows account and plan

The account screen SHALL display the signed-in user's account identity (email) and their plan with
remaining monthly quota, sourced from the profile and usage endpoints, scoped to the caller.

It SHALL additionally present the plan's **name, price, billing cadence, and what the plan
includes**, read from the plan catalog, and SHALL show quota as used against the plan's limit. The
email SHALL be shown but SHALL NOT be editable on this screen, with the reason stated.

#### Scenario: Account and plan are shown

- **WHEN** a signed-in user opens the account screen
- **THEN** their email and their plan with remaining quota are shown

#### Scenario: The plan card states price and inclusions

- **WHEN** the plan card renders for the caller's plan
- **THEN** it shows that plan's name, price, cadence, and the list of what it includes

#### Scenario: The email is displayed but not editable

- **WHEN** the profile card renders
- **THEN** the email is shown in a disabled control with the reason it cannot be changed here

## ADDED Requirements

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

### Requirement: Billing controls state that payment is not connected

The account screen SHALL present the plan-change and payment-method areas in a disabled state that
says plainly that billing is not connected yet, rather than offering controls that do nothing.
While billing is not connected, the screen SHALL NOT display a payment method, an invoice, a
renewal date, or a cancellation control.

#### Scenario: Plan change is visibly unavailable

- **WHEN** the plan card renders
- **THEN** the plan-change control is present but disabled, and the reason is stated

#### Scenario: No payment method is implied

- **WHEN** the payment area renders
- **THEN** it states that no payment method is connected and shows no card, renewal date, or
  cancellation control
