# marketing-site (delta)

## ADDED Requirements

### Requirement: The commercial site is served in English and Spanish

Every page of the commercial site SHALL be available in both English and Spanish. The Spanish
pages SHALL be served under an `/es/` prefix with Spanish path segments, and SHALL declare Spanish
as their document language.

Language SHALL NOT be chosen for the visitor. The system SHALL NOT redirect, or vary the page
served at a URL, on the basis of a request header or a stored preference — the language a visitor
asked for is the one they get.

#### Scenario: Both languages are reachable at stable URLs

- **WHEN** a visitor opens a page in either language
- **THEN** that page is served in that language, and its document language attribute matches

#### Scenario: No visitor is redirected by language

- **WHEN** a visitor requests a URL in either language, with any `Accept-Language`
- **THEN** the page served is the one that URL names

### Requirement: A visitor can switch language without losing their place

Every page SHALL offer a control that switches to the same page in the other language, labelled
with the language it switches to.

The control SHALL link the counterpart page, never the other language's home page.

#### Scenario: The toggle preserves the page

- **WHEN** a visitor activates the language control on any page
- **THEN** they arrive at the same page in the other language

### Requirement: The two languages are declared as one cluster

Each page SHALL carry a self-referencing canonical, an alternate for each language including
itself, and an `x-default`. The alternates SHALL be reciprocal: the set of URLs declared by a page
SHALL be identical to the set declared by its counterpart.

The URL of every page in every language SHALL come from a single source used by the canonical, the
alternates, the language control and the sitemap alike.

#### Scenario: Alternates are reciprocal

- **WHEN** the alternates of a page and of its counterpart are compared
- **THEN** both declare the same set of URLs

#### Scenario: The sitemap declares the same pairing

- **WHEN** the sitemap is read
- **THEN** every page in both languages appears, each declaring the same alternates as its page

### Requirement: A locale is a bundle of strings, not a second implementation

The page renderers SHALL be written once and parameterised by locale. A language SHALL NOT be
served by a duplicated renderer.

Every string a renderer emits SHALL come from the locale bundle, including the short structural
strings inside controls — a page whose prose is translated while its controls are not is a worse
outcome than an untranslated page.

#### Scenario: One renderer serves both languages

- **WHEN** a section is rendered in either language
- **THEN** it is produced by the same renderer, given a different locale bundle

#### Scenario: No English falls through into a Spanish page

- **WHEN** the Spanish pages are rendered
- **THEN** no string authored for the English locale appears in them

#### Scenario: A locale cannot be partially defined

- **WHEN** a locale bundle is missing a string another locale defines
- **THEN** the build fails rather than rendering the missing value
