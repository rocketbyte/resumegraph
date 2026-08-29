## ADDED Requirements

### Requirement: Every repeatable location in the resume is declared data

`libs/core` SHALL declare a `COLLECTIONS` table naming every repeatable location in a
`ResumeObject`. Each entry SHALL carry its path, its item schema, its **arity** (`one` or `many`),
the **shape** it renders as (`field`, `entry`, `bullet`, `inline`), whether it may be reordered, a
minimum length where one applies, and a factory that mints a blank item.

`APPENDABLE_SECTIONS` SHALL become a projection of this table rather than a second list, so a
collection cannot be addable in one place and unknown in another.

The table SHALL be framework-free data in the manner of `TEMPLATES` and `PLANS`: no component, no
React import, and no knowledge of which template renders it.

#### Scenario: Arity decides whether anything can be added

- **WHEN** a surface asks whether the professional summary accepts an addition
- **THEN** the table answers no, because its arity is `one`, and no control has to encode the
  exception

#### Scenario: The appendable sections are derived, not restated

- **WHEN** the appendable sections are read
- **THEN** they are exactly the `many`-arity collections the table declares, and no separate list
  exists that could disagree

### Requirement: An ordering is stored as slot references and applied last

The overlay SHALL express a reordering as an ordered list of **slot references**, where a slot is
either a base index (an entry the writer produced) or the `ref` of an addition this overlay made.
It SHALL NOT express a reordering by rewriting the paths of stored replacements.

`applyPresentation` SHALL resolve operations in the order: additions, declared sections,
replacements, orderings. Replacements SHALL therefore address the positions they were written
against, before anything moves.

Resolution SHALL be total. A slot that does not resolve SHALL be dropped from the ordering; an
entry no slot names SHALL keep its natural order after those that are named; a duplicated slot
SHALL keep its first occurrence. A stored ordering SHALL never cause a resume to fail to render.

A single exported function SHALL be the only definition of the mapping between display position
and base position, so that no renderer recomputes it.

#### Scenario: A replacement survives a reordering

- **WHEN** a candidate edits the second experience entry and then moves it to the top
- **THEN** the edited text appears on that entry in its new position, and no other entry changes

#### Scenario: An ordering written against a different resume degrades

- **WHEN** a stored ordering names a base index the current resume does not have
- **THEN** that slot is dropped, the remaining entries render in their natural order, and the
  document opens

#### Scenario: Dropping an addition does not disturb the ordering

- **WHEN** an addition named by a slot is removed
- **THEN** the ordering resolves without it and the entries around it keep their relative order

### Requirement: A minted entry carries guidance, never content

An entry minted by an authoring action SHALL have empty fields and a placeholder per field
describing what belongs there.

A placeholder SHALL NOT be a value: it SHALL NOT be stored in the overlay, SHALL NOT appear in the
plain-text export, and SHALL NOT be extractable from the rendered document as text.

An entry whose every field is still unfilled SHALL be omitted from the export, and the omission
SHALL be reported to the candidate rather than performed silently.

#### Scenario: An untouched added entry stores nothing

- **WHEN** a candidate adds an experience entry and saves without typing into it
- **THEN** the overlay records the addition and no field value, and the export contains no
  placeholder text

#### Scenario: The export says what it left out

- **WHEN** a document is exported while an added entry is still entirely unfilled
- **THEN** that entry is absent from the exported document and the candidate is told it was

#### Scenario: An emptied field is unfilled, not invalid

- **WHEN** a candidate clears the employer name on an entry
- **THEN** the field shows its guidance, stores nothing, and is omitted from the export, and the
  document still opens — while the writer's own schema continues to refuse the same value, because
  it is the writer's contract and not the document's

## MODIFIED Requirements

### Requirement: Structured resume object schema

The tailored resume SHALL be a structured object — name, contact, links, summary, skills,
experience entries with company/title/dates/bullets/tech, education, certifications, and the
candidate's own `custom_sections` — validated by a Zod schema in `libs/core` from which the
TypeScript types are inferred.

The schema SHALL remain the single source of truth for the API contract, the LLM's structured
output, and the UI's types.

Every repeatable location in this object SHALL be declared in the `COLLECTIONS` table, and the
table SHALL be checked against the schema so that a repeatable field cannot exist without a
declaration, nor a declaration without a field.

The writer's output schema SHALL remain unable to express a custom section or an authored entry,
so that content the product did not ground can only have come from the candidate.

#### Scenario: The resume object validates against its schema

- **WHEN** a tailored resume object is produced
- **THEN** it parses against `ResumeObjectSchema` and its inferred type is used by the API, the
  editor, and every template

#### Scenario: No repeatable field is undeclared

- **WHEN** the collections table is compared against the resume schema
- **THEN** every array-valued location in the schema has exactly one declaration, and every
  declaration addresses a location the schema has
