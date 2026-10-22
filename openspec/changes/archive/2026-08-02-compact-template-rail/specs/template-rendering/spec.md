## ADDED Requirements

### Requirement: Every template supplies its own miniature

Each template in the catalog SHALL supply a **miniature** of its own layout, alongside the renderer
that draws its document, so that what the chooser shows for a template is decided by that template
rather than by the chooser.

The miniature SHALL depict the template's distinguishing structure — its header treatment and its
column count — rather than the content of any particular resume. It SHALL contain no resume text
and no account data.

Every template the catalog offers SHALL have a miniature. A template with no miniature SHALL NOT be
possible to add.

Miniatures SHALL be presentational only: they SHALL carry no accessible name of their own, and a
card's accessible name SHALL remain its template's name.

#### Scenario: The catalog and the miniatures name the same templates

- **WHEN** the catalog's templates and the available miniatures are compared
- **THEN** they name exactly the same templates

#### Scenario: A miniature depicts its own template

- **WHEN** two templates differ in header treatment or column count
- **THEN** their miniatures differ correspondingly

#### Scenario: A miniature carries no personal data

- **WHEN** a miniature is rendered
- **THEN** it draws only the template's structure, and no text from any resume

#### Scenario: The miniature adds nothing for assistive technology

- **WHEN** a template's card is read by a screen reader
- **THEN** it is announced by its template's name, and the miniature contributes no separate label
