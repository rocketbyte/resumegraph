## ADDED Requirements

### Requirement: A document's sections are stored, ordered data

The stored presentation SHALL record the document's **composition**: which sections the document
contains and in what order. Each entry SHALL either reference a section the résumé already has, or
describe a section the candidate added.

An absent composition SHALL mean the template's own default order, so a document that has never
been composed renders exactly as it does today.

Composition SHALL be **template-independent**: the same composition SHALL apply unchanged when the
template changes, and switching template SHALL preserve every removal, addition and ordering.

#### Scenario: An uncomposed document renders in the template's order

- **WHEN** a résumé with no stored composition is rendered
- **THEN** it shows the template's default sections in the template's default order

#### Scenario: Composition survives a template change

- **WHEN** a candidate removes a section, adds another, switches template, and saves
- **THEN** both changes are present and applied in the new template

### Requirement: A candidate can remove a section without losing its content

A candidate SHALL be able to remove any section of the document. A removed section SHALL be absent
from the rendered document and from every export.

Removal SHALL be **omission, not deletion**: the résumé's own content SHALL be unchanged, so
re-adding the section SHALL restore it exactly as it was, including any edits made to it.

Removing a section SHALL NOT alter the template, and SHALL NOT affect any other document using that
template.

#### Scenario: A removed section does not render

- **WHEN** a candidate removes the Skills section
- **THEN** it is absent from the document on screen and from every export

#### Scenario: Re-adding a removed section restores its content

- **WHEN** a candidate removes a section that carried their edits, and later re-adds it
- **THEN** the section returns with its content and its edits intact

#### Scenario: Removal is scoped to the document

- **WHEN** a candidate removes a section
- **THEN** the template is unchanged and another résumé using it still offers that section

### Requirement: A candidate can add a section from a catalog of recognised sections

The product SHALL offer a **catalog of addable sections** as data, each declaring an
ATS-recognised heading and the block shape it composes from.

An added section SHALL render in the **selected template's own pattern**, using the same headings,
spacing and entry layout as the sections the template already draws. No template SHALL need to know
which sections the catalog contains.

A candidate MAY set a heading that is not one the catalog recommends. When they do, the product
SHALL state that a non-standard heading reduces how reliably applicant-tracking software segments
the résumé. It SHALL NOT silently accept it, and SHALL NOT refuse it.

An added section SHALL NOT be able to specify its own typography, colour, width, column, or
position. Appearance SHALL remain the template's.

#### Scenario: An added section adopts the template's pattern

- **WHEN** a candidate adds a Projects section
- **THEN** it renders with the same heading treatment and entry layout as the template's other
  sections

#### Scenario: The same added section renders differently in different templates

- **WHEN** a document with an added section is switched between two templates
- **THEN** the section is drawn in each template's own pattern, with the same content

#### Scenario: A non-standard heading is permitted and its cost is stated

- **WHEN** a candidate sets a heading the catalog does not recommend
- **THEN** the heading is accepted, and the product states that it reduces ATS segmentation

#### Scenario: An added section carries no presentation of its own

- **WHEN** an added section is inspected
- **THEN** it carries a heading and content, and no typography, colour, dimension, column, or
  position

### Requirement: A new section arrives with guidance that can never become content

An added section SHALL be created with **placeholder text describing what belongs in each field**,
so that a candidate is told what the section is for rather than shown empty space.

A placeholder SHALL NOT be a value. It SHALL NOT be stored, SHALL NOT appear in the overlay, SHALL
NOT be exported, and SHALL NOT be extractable from an exported document. A field showing a
placeholder SHALL be treated as empty.

An export of a section whose fields are all still placeholders SHALL **omit that section** and SHALL
tell the candidate that it was omitted and why.

#### Scenario: A new section explains itself

- **WHEN** a candidate adds a Projects section
- **THEN** each of its fields shows text describing what belongs there

#### Scenario: A placeholder is never stored

- **WHEN** a candidate adds a section and saves without typing in it
- **THEN** the stored document holds no placeholder text

#### Scenario: A placeholder never reaches an export

- **WHEN** a document containing an untouched added section is exported
- **THEN** the exported file contains none of the placeholder text

#### Scenario: An entirely unfilled section is omitted and reported

- **WHEN** a document is exported and one added section is still entirely placeholders
- **THEN** that section is omitted from the file, and the candidate is told it was omitted

#### Scenario: A partially filled section is kept

- **WHEN** an added section has at least one field the candidate has written
- **THEN** the section is exported, and its unfilled fields render as empty rather than as
  placeholder text

### Requirement: Every addressable part of a document has a stable identity

Every entry a candidate can edit or reorder SHALL carry a **stable identifier** that does not change
when the document around it changes.

An identifier SHALL be assigned by the system, SHALL NOT be produced by a language model, and SHALL
NOT be derived from content that a candidate can edit.

An edit SHALL be addressed by identity. Reordering, adding or removing anything in the document
SHALL leave every other edit pointing at the same content it did before.

#### Scenario: An edit survives a reordering

- **WHEN** a candidate edits an entry and the sections around it are reordered
- **THEN** the edit still applies to the same entry

#### Scenario: An edit survives an insertion

- **WHEN** a section is added above an edited entry
- **THEN** the edit still applies to the same entry

#### Scenario: Identifiers cost no model call

- **WHEN** identifiers are assigned
- **THEN** no model call is made and no prompt or model output schema includes them

#### Scenario: Editing content does not change identity

- **WHEN** a candidate rewrites the text of an entry
- **THEN** that entry's identifier is unchanged and every edit under it still applies

### Requirement: A stored document records the versions it was written at

A stored presentation SHALL record the **schema version** it was written at and the **render
version** it was authored against.

A document SHALL be rendered at the render version it records, so that a change to templates, fonts,
or composition rules SHALL NOT change how an already-saved document renders.

When a newer render version is available for a document, the product SHALL let its owner adopt it
deliberately. Adopting it SHALL be an explicit act, and SHALL NOT happen merely because the document
was opened.

What the owner is told SHALL be expressed as the **effect on their document** — that its styling has
been updated and that this may change where its pages break — and SHALL NOT expose version numbers,
schema names, or any other internal identifier. A candidate SHALL NOT be asked to understand the
product's versioning in order to answer.

A document written at an older schema version SHALL remain readable and renderable.

#### Scenario: A saved document does not reflow when rendering changes

- **WHEN** the rendering behaviour changes and a previously saved document is opened or exported
- **THEN** it renders as it did when it was saved

#### Scenario: Adopting a new version is deliberate

- **WHEN** a newer render version is available for a document
- **THEN** the owner is told, and the new version applies only once they adopt it

#### Scenario: The owner is told the effect, not the mechanism

- **WHEN** an owner is offered an updated rendering
- **THEN** they are told what changes about their document, and no version number, schema name, or
  internal identifier is shown

#### Scenario: An older stored document still opens

- **WHEN** a document written at an earlier schema version is read
- **THEN** it is migrated on read, renders identically to how it rendered before, and is written at
  the current version only when the owner saves

### Requirement: Migrating a stored document changes nothing about how it renders

Migration between stored schema versions SHALL be a **pure function**, SHALL make no model call, and
SHALL write nothing during a read.

For every document written at an earlier version, rendering the migrated document SHALL produce the
same content as rendering the original did. A migration that cannot preserve a stored edit SHALL
preserve the document and report the edit it could not carry, rather than dropping it silently.

#### Scenario: Migration preserves the rendered document

- **WHEN** a document written at an earlier schema version is migrated and rendered
- **THEN** its rendered content is the same as before the migration

#### Scenario: Reading does not write

- **WHEN** a stored document is read and migrated
- **THEN** nothing is written until the owner saves

#### Scenario: An uncarriable edit is reported, not dropped

- **WHEN** a stored edit cannot be expressed at the new version
- **THEN** the document still renders and the edit is reported rather than silently discarded
