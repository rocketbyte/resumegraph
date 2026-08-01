## ADDED Requirements

### Requirement: A template declares a block vocabulary rather than a fixed set of sections

A template SHALL express its layout as a **vocabulary of blocks** — a section heading, an entry row,
a bullet list, an inline list, and a paragraph — plus a default composition naming which sections it
draws and in what order.

A template SHALL NOT hard-code which sections exist. Rendering SHALL walk the document's composition
and draw each section through the template's vocabulary, so a section the template has never heard
of renders in that template's own pattern.

Adding a section type to the product SHALL require **no change to any template**.

A template's stated ATS guarantees SHALL hold for every block in its vocabulary, so that no
composition reachable through the vocabulary can contradict what the template's card claims.

#### Scenario: A template renders a section it does not know

- **WHEN** a document containing an added section is rendered in a template
- **THEN** the section is drawn using that template's heading, spacing and entry treatment

#### Scenario: A new section type touches no template

- **WHEN** a section type is added to the catalog
- **THEN** no template's code changes

#### Scenario: Section order comes from the document

- **WHEN** a document's composition orders its sections
- **THEN** the template renders them in that order rather than in its own default

#### Scenario: The vocabulary cannot contradict the ATS claims

- **WHEN** each block in a template's vocabulary is checked against that template's stated
  guarantees
- **THEN** every block satisfies them
