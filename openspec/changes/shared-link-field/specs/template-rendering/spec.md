## MODIFIED Requirements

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

#### Scenario: Every template renders a link by its text

- **WHEN** a resume whose links carry text is rendered in any template in the catalog
- **THEN** that template shows each link's text, and its address only where there is no text

#### Scenario: Every template offers to add a link

- **WHEN** a resume with no links is opened for editing in any template in the catalog
- **THEN** that template offers a control to add one
