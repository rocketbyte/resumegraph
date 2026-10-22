# app-localization — Delta

## ADDED Requirements

### Requirement: The app supports a defined set of locales

The web app SHALL support English (`en`, the base locale) and Spanish (`es`). Each locale SHALL be
named in its own language wherever a candidate chooses one. `libs/core` SHALL expose the locale codes
as a Zod enum, and the app's message configuration SHALL list exactly the same codes. A locale SHALL
be added only together with its complete catalog.

#### Scenario: The two locale lists agree

- **WHEN** the test suite compares the app's configured locales with the core locale enum
- **THEN** they contain exactly the same codes

#### Scenario: An unsupported code is rejected

- **WHEN** a locale code that is not supported is parsed with the core locale enum
- **THEN** parsing fails

#### Scenario: Options are named in their own language

- **WHEN** the active locale is `es` and the language choices are shown
- **THEN** the English option is labelled "English" and the Spanish option "Español"

### Requirement: Every string the app shows comes from its message catalog

The web app SHALL take every string a candidate reads on screen from the catalog of the active
locale: text, accessible names, titles, tooltips, placeholders, empty states, error messages and
notices. This SHALL include the editor's own controls in the app, the interview coach, and the
checkout order summary, which the app supplies with its words. Messages SHALL be compiled ahead of
time into typed functions, so a reference to a missing message or a missing parameter fails
type-checking. Sentences SHALL be single messages with parameters, never assembled from fragments;
markup inside a sentence SHALL be placed by the app around the translated sentence. The resume
templates, and text written by the model or by the candidate, are outside this requirement.

#### Scenario: A missing parameter fails the type check

- **WHEN** a message that takes a parameter is called without it
- **THEN** type-checking fails

#### Scenario: The app renders in Spanish

- **WHEN** the app language is `es` and the Settings screen is rendered
- **THEN** its heading and controls are shown in Spanish

#### Scenario: A count uses the locale's plural form

- **WHEN** a message about one question and a message about three questions are rendered in `es`
- **THEN** each uses the Spanish singular or plural form respectively

### Requirement: Every locale carries every message

The catalogs SHALL contain the same keys in every locale, no empty message, and no placeholder a
locale's message uses that the English message is not given. A message SHALL be plural in every
locale or in none. These checks SHALL run in CI.

#### Scenario: A missing translation fails CI

- **WHEN** a key exists in the English catalog and not in the Spanish one
- **THEN** the catalog check fails

#### Scenario: A mismatched parameter fails CI

- **WHEN** a Spanish message uses a placeholder its English message does not have
- **THEN** the catalog check fails

### Requirement: Core-owned text is shown in the reader's language

The app SHALL show text defined in `libs/core` — plan feature lines and taglines, billing terms,
template descriptions and "what a screener sees" lines, base theme, spacing and ink names, and the
knowledge-base rules shown as interview tips — through catalog messages looked up by the stable key
core already has. Core SHALL stay English. Each such message's English SHALL equal core's own text,
and each SHALL have a translation in every locale, checked in CI. Text with no matching message
SHALL be shown in core's English rather than omitted.

#### Scenario: Core changes a line nobody translated

- **WHEN** a plan's feature line or a template's description is reworded in core without updating
  the catalog
- **THEN** the core-text check fails

#### Scenario: A plan line in Spanish

- **WHEN** the app language is `es` and the plans screen is rendered
- **THEN** each plan's feature lines are shown in Spanish, and plan names are shown unchanged

### Requirement: The active locale is resolved before first render and switches in place

The app SHALL resolve its language, before the first render, from this session's choice, else the
choice remembered on this device, else the browser's preferred languages, else English, and SHALL
set `<html lang>` to it. A device that cannot store the choice SHALL still start and keep the
session's choice. Choosing a language SHALL apply it to the whole app immediately, without a page
reload, keeping the current address. When the account profile loads, its saved language SHALL be
applied unless the candidate chose one during this session; a language chosen before signing in
SHALL be saved to the account, and an account with no saved language SHALL be saved with the one
detected on this device. The adopted language SHALL be remembered on the device. On a device with no
remembered language, the signed-in app SHALL NOT render until the account's language is known, so
it never paints in one language and then switches to another.

#### Scenario: The browser's language is used on a first visit

- **WHEN** a visitor with no remembered choice has a browser preferring Spanish
- **THEN** the app starts in Spanish

#### Scenario: An unsupported browser language falls back to English

- **WHEN** a visitor's browser prefers only an unsupported language
- **THEN** the app starts in English

#### Scenario: Blocked storage does not break start-up

- **WHEN** reading or writing device storage throws
- **THEN** the app starts, and a language chosen in the session still applies

#### Scenario: The account's language follows the user to a new device

- **WHEN** a user whose account language is `es` signs in on a device with no remembered choice
- **THEN** the loading screen holds until the profile loads, and the app's first paint is Spanish
- **AND** the next visit on that device starts in Spanish without waiting for the profile

#### Scenario: An account with no language takes the detected one

- **WHEN** a user whose account has no saved language signs in with a browser preferring Spanish
- **THEN** the app starts in Spanish and the account is saved with `es`

#### Scenario: A choice in this session is not overridden

- **WHEN** the user chose English this session and the profile then loads with `es`
- **THEN** the app stays in English, and the account is updated to English

#### Scenario: Switching keeps what was typed on the sign-in page

- **WHEN** a visitor types an email on the sign-in page and switches to Español
- **THEN** the page is shown in Spanish and the email is still in the field

### Requirement: Dates, numbers and prices follow the active locale

Dates, relative times, numbers and prices shown by the app SHALL be formatted with the platform's
`Intl` formatters for the active locale. Dates inside a resume are data and SHALL be shown as
written.

#### Scenario: A price is formatted in Spanish

- **WHEN** a price of 2295 cents in USD is shown with the app language `es`
- **THEN** it is formatted by the Spanish number rules

#### Scenario: Resume dates are left as written

- **WHEN** a resume entry dated `2022-02` is shown with the app language `es`
- **THEN** the entry's date is unchanged

### Requirement: Transport failures are not shown verbatim

The app SHALL NOT show a transport or developer error message to a candidate. Where a known reason
is returned it SHALL be shown as its translated message; any other failure SHALL be shown as a
translated general message.

#### Scenario: An unknown failure is not shown verbatim

- **WHEN** writing a tailored resume fails with `stream failed: 502`
- **THEN** the candidate sees a translated message saying it could not be finished, and not the
  status text
