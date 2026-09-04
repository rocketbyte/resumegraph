# marketing-site (delta)

## ADDED Requirements

### Requirement: The commercial site is served in English and Spanish

Every page of the commercial site SHALL be available in both English and Spanish. The Spanish
pages SHALL be served under an `/es/` prefix with Spanish path segments, and SHALL declare Spanish
as their document language.

The site MAY send a first-time visitor to the language their browser prefers, and SHALL do so
only from the site root. Every other URL SHALL serve the page it names, whatever language the
visitor's browser prefers — a deep link that redirects breaks a shared URL, and it is what makes a
language-detecting site uncrawlable.

No URL SHALL vary the content it serves by request header. Where a preference is applied it SHALL
be applied by the client after the page is served, so that each URL remains one document for a
crawler, which sends no language preference and therefore reaches the default.

An explicit choice SHALL take precedence over a detected one, and SHALL persist, so the site never
overrides a decision the visitor has already made.

#### Scenario: Both languages are reachable at stable URLs

- **WHEN** a visitor opens a page in either language
- **THEN** that page is served in that language, and its document language attribute matches

#### Scenario: A deep link is never redirected

- **WHEN** a visitor opens any URL other than the root, with any browser language
- **THEN** they are served the page that URL names

#### Scenario: A crawler reaches every page

- **WHEN** a client that expresses no language preference requests any URL
- **THEN** it receives that URL's own document

#### Scenario: An explicit choice outlives the detected one

- **WHEN** a visitor whose browser prefers one language chooses the other
- **THEN** that choice is applied on their subsequent visits to the root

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
