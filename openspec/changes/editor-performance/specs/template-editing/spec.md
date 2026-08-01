## MODIFIED Requirements

### Requirement: The design is not arbitrarily addressable

An editable template SHALL expose **no mechanism** by which a candidate could move, reparent, or
reorder any part of the document: no element in an editable template tree SHALL be draggable, be a
drop target, or accept a reorder, insert, or delete instruction for anything other than a bullet.
This SHALL hold by the absence of such a mechanism rather than by configuration that declines to
use one.

An editable node SHALL expose **no arbitrary presentational surface**: it SHALL NOT accept a style
object, a class name, a dimension, a spacing value, a raw font, or a raw colour. It MAY accept
**bounded formatting values drawn from the catalog** — a boolean emphasis, a named alignment, a
named ink — whose meaning is decided by the template's stylesheet rather than by the caller.

All typography, spacing, margins, and page geometry SHALL remain the template's. The editor SHALL
present no control that moves, adds, removes, resizes, or reorders a section.

#### Scenario: No node exposes a way to move anything

- **WHEN** the editable node components are inspected
- **THEN** none of them renders a draggable element, registers a drop target, or accepts a
  property through which its position could be changed

#### Scenario: No node accepts an unbounded presentational property

- **WHEN** the registered editable nodes' accepted properties are inspected
- **THEN** none of them accepts a style object, class name, dimension, spacing, raw font, or raw
  colour value

#### Scenario: Formatting properties are drawn from the catalog

- **WHEN** a node accepts an alignment or an ink
- **THEN** its accepted values are exactly those the catalog defines, and a value outside them is
  rejected

#### Scenario: A candidate cannot reorder sections

- **WHEN** the editor is open
- **THEN** it offers no control that moves, adds, or removes a section

### Requirement: An edit is stored as a domain overlay, never as an editor tree

The persisted result of editing SHALL be a **presentation**: a template identifier plus a **list of
edits**, each naming a path into the structured resume and carrying the whole replacement value at
that path. A path SHALL appear at most once, since two replacements of one field is an ambiguity
rather than an ordering question.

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
- **THEN** it contains only a template identifier, resume field paths, and their values — no
  component name, node identifier, or editor-internal key

## ADDED Requirements

### Requirement: Editing one field costs one field

The work an edit causes SHALL be proportional to the field being edited, not to the size of the
document. Editing one field SHALL NOT cause the document's other fields to re-render, and SHALL
NOT cause the whole document to be re-read in order to determine what changed.

Selection SHALL be subject to the same rule: selecting or deselecting a field SHALL NOT re-render
the fields around it.

An edit SHALL NOT cause the editor to be re-created. The candidate's selection SHALL survive any
state change originating outside the document — an entitlement resolving, a save completing, a
status changing — so that editing controls cannot disappear from under the cursor.

#### Scenario: Typing re-renders only the field being typed in

- **WHEN** a candidate types into one field of a multi-section résumé
- **THEN** no other field of the document re-renders

#### Scenario: The overlay is not rediscovered on each keystroke

- **WHEN** a candidate types into one field
- **THEN** the overlay is derived without reading every other field's value

#### Scenario: Selection survives an unrelated state change

- **WHEN** a candidate has a field selected and a state change arrives from outside the document
- **THEN** the same field is still selected and still editable

### Requirement: The editor's cost does not grow with the length of the session

The editor SHALL NOT retain a per-edit record that grows without bound. After an extended editing
session, the memory the editor holds for a document SHALL be proportional to that document's
content and its overlay, and SHALL NOT be proportional to the number of edits made along the way.

#### Scenario: Editing at length retains nothing per keystroke

- **WHEN** a candidate makes many successive edits to a document
- **THEN** the editor retains no accumulating per-edit history, and what it holds is determined by
  the document's current content and overlay

### Requirement: The editor loads the template it renders

Opening the editor SHALL load the renderer for the template being displayed, and SHALL NOT require
the renderers of templates that are not displayed. Selecting a different template SHALL load that
template's renderer at that point.

While a renderer is being loaded, the editor SHALL present the document's page frame rather than
collapsing the layout, and SHALL NOT report an error.

#### Scenario: An unselected template's renderer is not required up front

- **WHEN** the editor opens on one template
- **THEN** the renderers of the catalog's other templates are not required in order to display it

#### Scenario: Switching template loads its renderer

- **WHEN** a candidate selects a template whose renderer has not been loaded
- **THEN** the document is rendered in that template once its renderer is available, with the
  overlay intact
