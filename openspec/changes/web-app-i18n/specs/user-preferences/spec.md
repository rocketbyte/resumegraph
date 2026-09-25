# user-preferences — Delta

## ADDED Requirements

### Requirement: Language preference control

The Settings screen SHALL provide a Language section with a control to choose the app's language
from the supported locales. Each option SHALL be labelled with the language's own name ("English",
"Español"), regardless of the active locale. Choosing a language SHALL apply it to the whole app
immediately, remember it on the device, and save it to the account. If the account cannot be
updated, the language SHALL still apply on this device, and the screen SHALL say that it was not
saved to the account.

#### Scenario: Choosing a language applies and persists

- **WHEN** the user selects Español in Settings
- **THEN** the app is shown in Spanish at once, `<html lang>` is `es`, and the account is updated
  with `locale: "es"`

#### Scenario: Options are named in their own language

- **WHEN** the active locale is `es`
- **THEN** the English option is still labelled "English"

#### Scenario: The account cannot be updated

- **WHEN** the user selects a language and the profile update fails
- **THEN** the language still applies on this device and the screen says it was not saved to the
  account
