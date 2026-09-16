# user-preferences — Delta

## ADDED Requirements

### Requirement: Language preference control

The Preferences screen SHALL provide a control, beside the appearance control, to choose the app's
language from the supported locales. Each option SHALL be labelled with the language's own name
(for example "English", "Español"), regardless of the active locale. Choosing a language SHALL save
it to the account, remember it on the device, and apply it to the whole app immediately. If the
account cannot be updated, the language SHALL still apply on this device, and the user SHALL be
told that it was not saved to the account.

#### Scenario: Choosing a language applies and persists

- **WHEN** the user selects Español in Preferences
- **THEN** the app is shown in Spanish, and it stays in Spanish after a reload and on another
  device where the user signs in

#### Scenario: Options are named in their own language

- **WHEN** the active locale is `es`
- **THEN** the English option is still labelled "English"

#### Scenario: The account cannot be updated

- **WHEN** the user selects a language and the profile update fails
- **THEN** the language still applies on this device and the user is told it was not saved to
  their account
