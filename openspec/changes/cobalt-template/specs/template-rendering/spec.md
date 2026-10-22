## MODIFIED Requirements

### Requirement: A structural two-column template discloses its reading order

A template laid out as **structural columns** SHALL state in its guarantees that it is two columns
and SHALL state the order in which its text is read. Structural columns are separate regions of
content set side by side, rather than one list reflowed into visual tracks.

Such a template SHALL write its columns **in the order the page shows them** — the leading column
first — so that document order, the text a parser extracts, the printed document's text layer, and
the order the keyboard moves through the document's fields are all the same order.

A template SHALL NOT place a column visually ahead of a column that is written before it.

The order a template states SHALL name the sections a reader reaches first, rather than naming a
column, because a column name tells a candidate nothing about their resume.

Its guarantees SHALL NOT reuse the phrasing of a template whose columns are visual, because the
property that makes those safe does not hold here.

#### Scenario: The catalog states the arrangement

- **WHEN** a structurally two-column template's guarantees are read
- **THEN** they say the layout is two columns and name the sections its extracted text reaches
  first

#### Scenario: The columns are written in the order they are read

- **WHEN** a structurally two-column template's document is rendered
- **THEN** every section of the leading column appears before the first section of the other
  column in document order

#### Scenario: No column is moved ahead of one written before it

- **WHEN** the rendered document's visual column order and its document order are compared
- **THEN** they are the same order

#### Scenario: It does not borrow a visual-column claim

- **WHEN** a structurally two-column template's guarantees are read
- **THEN** they do not claim that the extracted text is linear

## ADDED Requirements

### Requirement: The Cobalt template reproduces its reference

The catalog SHALL include a `cobalt` template rendering a US-Letter document with:

- a **crest**: a hexagonal outline in the template's accent carrying initials derived from the
  candidate's name, set beside the name over two lines in the template's display face, with the
  contact details the resume holds stacked and right-aligned against the opposite margin;
- a **hairline closing the header**, spanning the full text width;
- a body of **two columns with no divider between them**: a narrow leading rail carrying the
  professional summary, the technical skills, the education and the certifications; and a wide
  column carrying the experience, the languages, the personal information, the locations and the
  websites/profiles;
- **every section heading set in the accent and underlined by a hairline spanning its own
  column**.

Every section SHALL be omitted rather than rendered empty when the resume holds no data for it.

The crest's initials SHALL be derived from the name and SHALL NOT be separately editable, so they
cannot disagree with the name beside them. The crest SHALL carry no text of its own and SHALL have
no accessible name, so it adds nothing to what a parser extracts.

The skills group naming the candidate's languages SHALL be rendered once, in the languages section,
and SHALL NOT also appear in the rail's technical skills.

The section printing the candidate's location SHALL render the same field the contact block
renders, so the document cannot show two locations that disagree.

#### Scenario: The document renders the reference's sections

- **WHEN** a resume populating every section is rendered
- **THEN** the crest, the name, the contact block, the summary, the technical skills, the
  education, the experience, the languages, the personal information, the locations and the
  websites sections all appear

#### Scenario: An absent section is omitted

- **WHEN** a resume has no links
- **THEN** no websites section and no empty heading is rendered

#### Scenario: The initials follow the name

- **WHEN** the candidate's name is edited
- **THEN** the crest's initials reflect the new name and were never separately editable

#### Scenario: The crest adds nothing to the extracted text

- **WHEN** the rendered document's text is extracted
- **THEN** it is the same with the crest present as without it, and the crest carries no
  accessible name

#### Scenario: Each heading is underlined across its own column

- **WHEN** a section heading is rendered in either column
- **THEN** a rule is drawn beneath it spanning that column's width and no further

#### Scenario: The languages group leaves the rail

- **WHEN** a resume has a skills group whose category names languages
- **THEN** it is rendered in the languages section and does not appear among the technical skills

### Requirement: A template may guarantee that it prints without background colour

The catalog SHALL include a template that makes **no printed mark requiring a background colour**:
every mark it draws SHALL be a glyph, a border, or a stroked outline, so the document prints
completely when the browser's background graphics are disabled.

Such a template SHALL state that guarantee, and its stylesheet SHALL declare no background on any
element that prints and SHALL declare no print-colour override — because a guarantee that a
document needs no forced colour is falsified by the presence of one.

A template that does force a background colour to print SHALL continue to say so. This requirement
adds an option to the catalog; it does not oblige every template to take it.

#### Scenario: The document is complete without background printing

- **WHEN** a document from such a template is printed with the browser's background graphics
  disabled
- **THEN** every element of the document is visible, and no text is lost against an unpainted
  ground

#### Scenario: The stylesheet cannot quietly contradict the guarantee

- **WHEN** such a template's stylesheet is inspected
- **THEN** it declares no background on a printed element and no print-colour override

#### Scenario: A template that needs a printed background still discloses it

- **WHEN** a template forces a colour to print
- **THEN** its own guarantees say so, and it does not claim this one
