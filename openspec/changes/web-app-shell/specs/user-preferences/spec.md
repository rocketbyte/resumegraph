## ADDED Requirements

### Requirement: Preferences screen shows account and plan

The Preferences screen SHALL display the signed-in user's account identity (email) and their plan
with remaining monthly quota, sourced from the profile and usage endpoints, scoped to the caller.

#### Scenario: Account and plan are shown

- **WHEN** a signed-in user opens Preferences
- **THEN** their email and their plan with remaining quota are shown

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
