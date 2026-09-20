## ADDED Requirements

### Requirement: The builder offers every supporting section, on every template

While a document is being authored, the builder SHALL offer an **Achievements**, a
**Courses**, a **Passions** and a **Languages** section, on every template in the catalog,
**including when the resume holds no entry for that section**.

Each SHALL be offered with the same capabilities every other section has: an entry can be
added, edited, moved and removed, and the gap above the section is adjustable through its
rail. These capabilities SHALL be the shared components, not a per-template
re-implementation.

An empty supporting section SHALL disappear from the document once authoring ends, so that
offering it in the builder never puts an empty heading on an exported resume.

#### Scenario: An empty section can be filled

- **WHEN** a candidate with no achievements opens the builder on any template
- **THEN** an Achievements section is shown, and adding an entry to it stores one

#### Scenario: The offer does not survive into the export

- **WHEN** a resume whose Achievements section was offered but left empty is exported
- **THEN** the exported document contains no Achievements heading

#### Scenario: A supporting section carries the same controls as any other

- **WHEN** a supporting section is inspected in the builder
- **THEN** it offers the adjustable gap and the entry add, move and remove its siblings
  offer

#### Scenario: A language is recorded with a level

- **WHEN** a candidate adds a language in the builder
- **THEN** they choose its level from the five the resume can hold, and no other value is
  offered

### Requirement: Every section can be renamed where it is printed

The builder SHALL let the candidate rename **every** named section of the résumé by editing the
heading in the document, on every template in the catalog. The heading SHALL be edited where it is
printed, not in a panel beside it.

A rename SHALL be stored as an ordinary field edit, so that it is saved, undone, exported and
carried between templates by the same path the rest of the document's text uses.

A section the candidate has not renamed SHALL print the template's own word for it, as real text
that a reader and a parser both see — never as guidance that is dropped from the export.

A heading equal to the template's own word SHALL NOT be recorded as a change. Opening a document
SHALL therefore report no change, and renaming a section back to its original name SHALL leave no
trace.

A heading SHALL NOT be left empty: clearing it returns the section to the template's own word.

#### Scenario: A section is renamed in the document

- **WHEN** a candidate edits a section's heading in the builder
- **THEN** the section prints the word they typed, on that template and on every other

#### Scenario: An untouched document reports no change

- **WHEN** a document whose sections have never been renamed is opened in the builder
- **THEN** no change is recorded for any heading and the document is not marked unsaved

#### Scenario: Undoing a rename leaves no trace

- **WHEN** a renamed section's heading is typed back to the template's own word
- **THEN** no heading change remains stored

#### Scenario: A cleared heading falls back to the template's word

- **WHEN** a candidate clears a section's heading
- **THEN** the section prints the template's own word for it rather than nothing
