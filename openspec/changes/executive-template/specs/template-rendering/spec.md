## ADDED Requirements

### Requirement: The catalog offers more than one template, each with its own guarantees

The catalog SHALL contain more than one template, and each SHALL state **its own** ATS guarantees
rather than inheriting another's.

A guarantee SHALL describe what that template's renderer actually does. A template whose layout is
not single-column SHALL NOT claim to be.

#### Scenario: Each template states guarantees true of itself

- **WHEN** the catalog is read
- **THEN** every template carries its own non-empty list of ATS guarantees

#### Scenario: A multi-column template does not claim a single column

- **WHEN** a template renders any part of its content in visual columns
- **THEN** its guarantees do not claim a single column, and instead state how a parser reads it

### Requirement: The Executive template reproduces its reference

The catalog SHALL include an `executive` template rendering a US-Letter document with:

- a coloured header band carrying a monogram derived from the candidate's name, the name in large
  capitals, and the contact details beneath it;
- body sections under small-capital headings separated by hairline rules;
- a **two-column** skills list;
- experience entries showing title and employer on one line with the date range aligned right,
  followed by bullets;
- education, languages, personal information, locations, and websites/profiles sections.

Every section SHALL be omitted rather than rendered empty when the résumé holds no data for it.

The monogram SHALL be derived from the name and SHALL NOT be separately editable, so it cannot
disagree with the name above it.

#### Scenario: The document renders the reference's sections

- **WHEN** a résumé populating every section is rendered
- **THEN** the header, summary, skills, experience, education, languages, personal information,
  locations and websites sections all appear

#### Scenario: An absent section is omitted

- **WHEN** a résumé has no links
- **THEN** no websites section and no empty heading is rendered

#### Scenario: The monogram follows the name

- **WHEN** the candidate's name is edited
- **THEN** the monogram reflects the new name and was never separately editable

#### Scenario: Skills read linearly despite two columns

- **WHEN** the skills section is rendered
- **THEN** its items are one list in document order, so extracted text reads them in sequence

#### Scenario: The coloured header prints its colour

- **WHEN** the document is printed
- **THEN** the header band's colour is forced rather than left to the browser's background setting

### Requirement: A template can decorate the sheets its document paginates onto

The paginated canvas SHALL allow a template to apply decoration to the **sheets** behind the
document, so that a frame or border appears on every page rather than once around a continuous
flow.

Decorated sheets SHALL remain inert: they SHALL carry no content, SHALL stay hidden from assistive
technology, and SHALL NOT affect where the document's content falls.

#### Scenario: Decoration repeats per page

- **WHEN** a template that decorates its sheets renders a document spanning several pages
- **THEN** every sheet carries the decoration

#### Scenario: Decoration changes no content

- **WHEN** sheets are decorated
- **THEN** the document's blocks fall exactly where they would undecorated, and the sheets remain
  hidden from assistive technology

### Requirement: A presentation applies to any template

An overlay stored while one template was selected SHALL apply unchanged when another is selected,
because it addresses résumé fields rather than template structure.

#### Scenario: Edits survive a switch between two real templates

- **WHEN** a candidate edits a field under one template and selects another
- **THEN** the edit is present and applied in the newly selected template
