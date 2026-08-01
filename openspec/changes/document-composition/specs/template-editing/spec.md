## ADDED Requirements

### Requirement: Adding and restoring a section are the same, discoverable gesture

Removing a section SHALL NOT hide the fact that it can be brought back. The control that adds a
section SHALL also be the control that restores a removed one, listing removed sections alongside
the ones that can be added, so a candidate never has to remember what they removed or find a
separate place to undo it.

The add control SHALL be discoverable without instructional text, and SHALL be reachable from the
document itself rather than only from a separate panel.

The control that removes a section SHALL be attached to the section it removes.

Section controls SHALL be chrome: absent from print and from every export, and SHALL NOT change the
document's layout when they appear.

#### Scenario: A removed section is visibly recoverable

- **WHEN** a candidate removes a section and opens the add-section control
- **THEN** the removed section is offered for restoring, alongside the sections that can be added

#### Scenario: Removal is attached to what it removes

- **WHEN** a candidate wants to remove a section
- **THEN** the control to do so is on that section

#### Scenario: Section controls are not printed

- **WHEN** the document is printed or exported
- **THEN** no add, remove, or restore control appears in the output

### Requirement: An unfinished section is visible before the candidate exports

A section whose fields are all still placeholders SHALL be marked as unfinished **in the editor**,
so the candidate learns it while they can still act on it.

Before an export is produced, the candidate SHALL be told if a section will be omitted for being
unfinished. They SHALL NOT first learn of the omission from the downloaded file.

Placeholder text SHALL be visually distinguishable from the candidate's own writing, so it cannot be
mistaken for content the product wrote.

#### Scenario: An unfinished section says so in the editor

- **WHEN** a candidate adds a section and does not fill it in
- **THEN** the section is marked as unfinished in the editor

#### Scenario: The omission is stated before download

- **WHEN** a candidate exports a document containing an unfinished section
- **THEN** they are told it will be omitted before the file is produced

#### Scenario: Guidance does not read as content

- **WHEN** a section shows placeholder text
- **THEN** it is presented distinctly from written content

### Requirement: The editor offers section removal and section addition

The editor SHALL let a candidate remove any section of the document, and add a section from the
catalog of addable sections.

Both SHALL be reversible: removing and re-adding a section SHALL restore it with its content and its
edits, and adding a section SHALL be removable in the same way as any other.

Both SHALL be part of the document's unsaved state, indicated and saved exactly as a text edit is.

The editor SHALL NOT offer a control that adds or deletes a **job, a school, or a skill group**.
Those are claims about the candidate's history, grounded through the interview rather than through
free typing; composing which sections a document shows is not.

#### Scenario: A section can be removed and re-added

- **WHEN** a candidate removes a section and then re-adds it
- **THEN** the section returns with its content and its edits

#### Scenario: Composition changes are saved like any other change

- **WHEN** a candidate removes or adds a section
- **THEN** the document reports unsaved changes, and saving stores the new composition

#### Scenario: Grounded history is still not structurally editable

- **WHEN** the editor is open
- **THEN** it offers no control that adds or deletes a job, a school, or a skill group

## MODIFIED Requirements

### Requirement: An edit is stored as a domain overlay, never as an editor tree

The persisted result of editing SHALL be a **presentation**: a template identifier, the document's
composition, and a **list of edits**, each naming a path into the structured resume and carrying the
whole replacement value at that path. A path SHALL appear at most once, since two replacements of one
field is an ambiguity rather than an ordering question.

A path SHALL address content by **stable identity**, not by position, so that reordering, adding or
removing anything in the document leaves every other edit pointing at the same content.

The overlay SHALL be a list rather than a keyed map, so that a store which merges documents cannot
resurrect an edit the candidate removed.

The presentation SHALL be defined and validated in the framework-free domain layer. No editor
representation of the document — a node tree, a component name, a node identifier, or any other
editor-internal key — SHALL be persisted, transmitted to the API, or stored, so that no stored
document depends on a front-end implementation.

An edit SHALL be recorded only where the value differs from the resume the writer produced; a
field the candidate did not change SHALL be absent from the overlay. A field whose value is
returned to what the writer produced SHALL cease to be an edit at the moment it matches, rather
than being recorded and later reconciled.

#### Scenario: Only changed fields are stored

- **WHEN** a candidate edits one bullet list and saves
- **THEN** the stored presentation holds exactly one edit, naming that bullet list's path

#### Scenario: An edit addresses content by identity

- **WHEN** a stored edit is inspected
- **THEN** its path names the entry's stable identifier rather than the entry's position

#### Scenario: Reverting a field removes its edit

- **WHEN** a candidate edits a field, saves, restores the writer's original wording, and saves again
- **THEN** the stored presentation no longer holds an edit for that field

#### Scenario: Reverting a field removes its edit before any save

- **WHEN** a candidate edits a field and then restores the writer's original wording
- **THEN** the document reports no edit for that field, and reports itself as having no unsaved
  change

#### Scenario: One field cannot be edited twice in one presentation

- **WHEN** a presentation names the same path in two edits
- **THEN** it is rejected

#### Scenario: An unchanged document stores no edits

- **WHEN** a candidate opens the editor and saves without typing
- **THEN** the stored presentation holds a template identifier and no edits

#### Scenario: The stored shape names no component

- **WHEN** a stored presentation is inspected
- **THEN** it contains only a template identifier, a composition, resume field paths, and their
  values — no component name, node identifier, or editor-internal key
