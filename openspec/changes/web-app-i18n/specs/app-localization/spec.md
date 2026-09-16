# app-localization — Delta

## ADDED Requirements

### Requirement: The app supports a defined set of locales

The system SHALL define its supported locales in one table, with English (`en`) as the base
locale and Spanish (`es`) supported. The table SHALL give each locale its name in its own
language. A locale SHALL be added to the table only together with its complete catalog. `libs/core` SHALL expose the locale codes as a Zod enum,
and the web app's message configuration SHALL list exactly the same codes. Adding a locale
SHALL require only a catalog and a table entry, not a change to any component.

#### Scenario: The two locale lists agree

- **WHEN** the test suite compares the web app's configured locales with the core locale enum
- **THEN** they contain exactly the same codes

#### Scenario: An unsupported code is rejected

- **WHEN** a locale code that is not in the table is parsed with the core locale enum
- **THEN** parsing fails

### Requirement: Every user-visible string comes from a message catalog

The product SHALL take every string a candidate can read on screen from the shared catalog of the
app language. This SHALL cover the web app, the editing controls drawn inside the résumé templates,
and the checkout order summary: text, accessible names, titles, tooltips, placeholders, empty
states, error messages and the browser tab title. Text defined in the framework-free core and shown
in the UI — template names and descriptions, knowledge-base rules, date-issue messages and plan
feature lines — SHALL be shown through catalog messages looked up by the stable id of what they
describe, and a new id without a message SHALL fail type-checking.

Messages SHALL be compiled ahead of time into typed functions, so that a reference to a missing
message or a missing parameter fails type-checking. The lint configuration of every rendering
project SHALL reject string literals in JSX, except for an allow-list of punctuation glyphs.
Sentences SHALL be single messages with parameters, never assembled from fragments.

#### Scenario: A literal in JSX fails lint

- **WHEN** a component in the web app, the templates or the billing summary renders a word as a JSX
  string literal
- **THEN** lint reports an error

#### Scenario: A missing parameter fails the type check

- **WHEN** a message that takes a parameter is called without it
- **THEN** type-checking fails

#### Scenario: A core id without a message fails the type check

- **WHEN** a knowledge-base rule is added to the core without a corresponding message
- **THEN** type-checking fails

#### Scenario: No unextracted text reaches the screen

- **WHEN** the coverage suite renders each main surface — including the editor with each template —
  in the pseudo-locale
- **THEN** every visible text node, placeholder, title and accessible name carries the pseudo-locale
  marker, except the document's printed words

#### Scenario: The app renders in Spanish

- **WHEN** the app language is `es` and the documents screen is rendered
- **THEN** its heading, filter, and actions are shown in Spanish

#### Scenario: The editor's controls follow the app language

- **WHEN** the app language is `es` and an empty education entry is being edited
- **THEN** its field placeholders and its add and remove controls are shown in Spanish

### Requirement: Every locale carries every message

Every locale's catalog SHALL contain every message defined in the base locale, with the same
parameter names and a non-empty value. The check SHALL run in CI, because the runtime silently
falls back to the base locale.

#### Scenario: A missing translation fails CI

- **WHEN** a message exists in the English catalog and not in the Spanish one
- **THEN** the catalog parity test fails and names the message

#### Scenario: A mismatched parameter fails CI

- **WHEN** a Spanish message uses a parameter name that its English counterpart does not
- **THEN** the catalog parity test fails

### Requirement: The active locale is resolved before first render

The web app SHALL resolve the active locale synchronously before its first render, in this
order: the language saved on the signed-in account; the language chosen on this device; the
first of the browser's preferred languages that matches a supported locale, by exact tag and then
by language subtag, never matching a locale written in a different script; English. The
document's `lang` attribute SHALL reflect the active locale from first paint. When the account's saved language differs from the active locale once the profile
loads, the app SHALL adopt it, remember it on the device, and reload at most once.

#### Scenario: The browser's language is used on a first visit

- **WHEN** a visitor with no saved or device choice has a browser that prefers `es-MX`
- **THEN** the app renders in Spanish and the document's `lang` is `es`

#### Scenario: An unsupported browser language falls back to English

- **WHEN** a visitor with no saved or device choice has a browser that prefers only `de`
- **THEN** the app renders in English

#### Scenario: A regional variant matches its language

- **WHEN** a visitor with no saved or device choice has a browser that prefers `es-AR`
- **THEN** the app renders in Spanish

#### Scenario: A device choice beats the browser language

- **WHEN** the device choice is `en` and the browser prefers `es`
- **THEN** the app renders in English

#### Scenario: The account's language follows the user to a new device

- **WHEN** a user whose account language is `es` signs in on a device whose active locale is `en`
- **THEN** the app switches to Spanish, remembers it on the device, and does not reload again

### Requirement: Dates, numbers, prices and plurals follow the active locale

The app chrome SHALL format dates, times, relative times, numbers, prices, lists and plural forms
for the active locale, using the platform's internationalisation APIs rather
than hand-written rules. Prices SHALL keep their currency and change only their presentation.
Dates that are part of a résumé's content SHALL NOT be reformatted.

#### Scenario: A timestamp is formatted in Spanish

- **WHEN** the active locale is `es` and a document's last-edited time is shown
- **THEN** it is phrased and formatted in Spanish

#### Scenario: A count uses the locale's plural form

- **WHEN** the documents count is 1 and then 2
- **THEN** each is shown with the correct singular or plural form for the active locale

#### Scenario: Résumé dates are left as written

- **WHEN** the active locale is `es` and a résumé containing the date `2024-03` is previewed
- **THEN** the date is shown as `2024-03`

### Requirement: Server errors are shown as localised messages

The web app SHALL present API failures by mapping their error codes and error classes to
catalog messages, and SHALL fall back to a generic localised message for an unrecognised
failure. It SHALL NOT display an exception's raw message text to the user.

#### Scenario: A known error code is localised

- **WHEN** the API answers `quota_exceeded` and the active locale is `es`
- **THEN** the user sees the Spanish message for that condition

#### Scenario: An unknown failure is not shown verbatim

- **WHEN** a request fails with an unrecognised error whose message is English text
- **THEN** the user sees the generic message in the active locale, not that text

### Requirement: A user downloads only their own language

The production build SHALL deliver to each user the strings of the active locale only, so that a
user's download does not grow with the number of supported locales. For every supported locale,
the entry chunk SHALL grow by no more than 8 KB gzip, and all JavaScript by no more than 20 KB
gzip, relative to the baseline recorded before localisation. A route's chunk SHALL carry only the
messages that route uses. Switching language SHALL load the chosen language's assets through a
full page load. The check SHALL run in CI.

#### Scenario: The build is within budget for every locale

- **WHEN** CI builds the web app with all supported locales
- **THEN** the bundle budget check passes for each locale's assets

#### Scenario: Another language's strings are not downloaded

- **WHEN** a user whose active locale is `en` loads the documents screen
- **THEN** none of the JavaScript it downloads contains the Spanish catalog's strings

#### Scenario: Adding a locale does not change another locale's size

- **WHEN** a locale is added to the table
- **THEN** the measured sizes of every other locale's assets are unchanged

#### Scenario: A budget breach fails CI

- **WHEN** a change makes all JavaScript grow by more than the budget
- **THEN** the budget check fails and reports the measured sizes

### Requirement: Printed words follow the document's language

A template SHALL draw every printed word the candidate did not write in the document's language:
section headings, and the display of the stored `Present` end-date token, in the editor preview and
in the exported file alike. The screen-only controls around the document SHALL follow
the app language. The words for every supported document language SHALL be available whatever the
app language, and each language's headings SHALL be the conventional ones recruiters and applicant
tracking systems expect in that language. Stored résumé content SHALL NOT be changed by the
document language.

#### Scenario: A Spanish document in an English app

- **WHEN** the app language is `en` and a document whose language is `es` is previewed
- **THEN** its section headings are in Spanish and the editor's controls are in English

#### Scenario: Preview and export agree

- **WHEN** a document whose language is `es` is exported
- **THEN** the exported file carries the same Spanish headings as the preview

#### Scenario: Present is displayed, not rewritten

- **WHEN** a role whose stored end date is `Present` is shown in a document whose language is `es`
- **THEN** the Spanish word for it is displayed and the stored value remains `Present`

#### Scenario: Every document language has every printed word

- **WHEN** the test suite checks the printed-word table
- **THEN** every supported language defines every term, and every template draws each of its
  section headings from the table

### Requirement: Non-Latin scripts render with suitable fonts

The app SHALL render every supported language's script with fonts suited to it, preferring the
fonts installed on the platform, and SHALL NOT download a web font to display a supported language.
The document SHALL choose its fallback fonts by the document language. The export renderer SHALL be
verified to print each supported language's script before that language is offered. Interface text
SHALL be emphasised by weight rather than only by italics.

#### Scenario: No font is downloaded for a language

- **WHEN** the app is loaded in any supported locale
- **THEN** the fonts it requests are the same as when it is loaded in English

#### Scenario: The document declares its language for typography

- **WHEN** a document's language differs from the app language
- **THEN** the sheet carries the document language as its `lang`, and its font fallbacks and line
  breaking follow it
