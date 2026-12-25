# template-localization Specification

## Purpose

TBD - created by archiving change template-i18n. Update Purpose after archive.

## Requirements

### Requirement: The resume library ships its own catalogs and needs no i18n dependency

`libs/resume-templates` SHALL take every string it shows from JSON catalogs it ships (English and
Spanish), resolved by code inside the library with no internationalisation dependency. The English
catalog SHALL define the catalog's shape, so a reference to a message it does not have fails
type-checking. Messages SHALL be whole sentences with named `{param}` placeholders; plurals SHALL be
chosen by the platform's plural rules and lists joined by the platform's list formatter. No string
SHALL be composed from English grammar at runtime.

#### Scenario: A plural follows the language's rules

- **WHEN** the editor language is `es` and the profile picker offers to add one role and three bullets
- **THEN** the add button reads "Añadir 3 puntos y 1 puesto"

#### Scenario: A noun takes its own article

- **WHEN** the editor language is `es` and a bullet's move-up control is shown
- **THEN** its title is "Subir este punto", and a skill's is "Subir esta habilidad"

### Requirement: The library works in English with no setup, and falls back per message

Without a locale provider, the library SHALL render every string in English. A catalog supplied by
a consumer MAY be partial; each message it lacks SHALL fall back to English. A locale code with no
catalog SHALL resolve to English.

#### Scenario: No provider

- **WHEN** a template is rendered with no locale provider
- **THEN** its controls and headings are English

#### Scenario: A partial catalog

- **WHEN** a consumer supplies a catalog for `fr` that translates only the zoom controls, and sets the editor language to `fr`
- **THEN** the zoom controls use the French words and every other control is English

### Requirement: Editor language and document language are separate

The editor language — controls, accessible names, field guidance, warnings — SHALL be the locale
given to the library's provider. The document language — default section headings, language
levels, and the document's accessible name — SHALL be `presentation.language`, absent meaning
English. A section heading the candidate typed SHALL be printed as typed in any language.

#### Scenario: A Spanish editor on an English resume

- **WHEN** the editor language is `es` and the resume's language is `en`
- **THEN** the controls are Spanish and the section headings print "Experience", "Education"

#### Scenario: A Spanish resume prints Spanish headings

- **WHEN** the resume's language is `es` and the candidate has not renamed Experience
- **THEN** the heading prints "Experiencia"

#### Scenario: A renamed heading is not translated

- **WHEN** the candidate renamed Experience to "Trayectoria" and the resume's language is `en`
- **THEN** the heading prints "Trayectoria"

### Requirement: The document language is stored with the presentation and honoured by the export

`ResumePresentation` SHALL carry an optional `language` locale code, accepted by the presentation
save and stored with it. The export renderer SHALL draw the document in the stored language, so
the file prints the headings the editor showed. A resume first saved from the app SHALL be saved
with the app's language; a stored presentation without a language SHALL keep printing English. The
editor SHALL offer a Document language control, and changing it SHALL be saved like any other
presentation change.

#### Scenario: The PDF matches the screen

- **WHEN** a resume whose presentation language is `es` is exported
- **THEN** the PDF's default headings are the Spanish ones shown in the editor

#### Scenario: Existing resumes are unchanged

- **WHEN** a resume saved before this change is opened or exported
- **THEN** its default headings are English

#### Scenario: A new resume starts in the app's language

- **WHEN** a candidate using the app in Spanish saves a new resume for the first time
- **THEN** its presentation is saved with language `es`

### Requirement: The catalogs are checked in CI

The test suite SHALL fail when a shipped catalog lacks a key the English catalog has, has an empty
message, or uses a placeholder its English message does not; and when the English words for
core-owned text — field guidance, collection nouns and section names, date warnings and language
levels — differ from `libs/core`'s own.

#### Scenario: A missing translation fails

- **WHEN** a message is added to the English catalog and not to the Spanish one
- **THEN** the catalog spec fails naming the key

#### Scenario: Core's words change

- **WHEN** a field's guidance changes in `libs/core`
- **THEN** the parity spec fails until the English catalog matches it
