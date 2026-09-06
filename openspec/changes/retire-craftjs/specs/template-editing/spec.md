## MODIFIED Requirements

### Requirement: The design is unreachable from the editor

The editing surface SHALL have **no capability to move, add, remove, or re-nest** any part of the
document. Stated as an absence rather than as a refusal, because a refusal is configuration: a
predicate answering `false` is one library upgrade away from answering something else, while a
capability that does not exist cannot be re-enabled by accident. Where such a capability exists in
a dependency, every node SHALL decline it AND the surface SHALL be structured so there is nothing
to decline — no drop target, and no drag connector called.

An editable field SHALL expose **no presentational surface at all**: it SHALL NOT accept a style,
class, colour, size, spacing, or layout property. All typography, spacing, and page geometry SHALL
come from the template.

The editing surface SHALL address a field by its **path in the structured resume** and by nothing
else. An identifier belonging to the editing mechanism — a node id, a component key — SHALL NOT be
what a field is known by, so that the mechanism can be replaced without the document's fields
being renamed.

The editor SHALL present no component palette, no layout controls, no style controls, and no
means of reordering, adding, or removing a section.

#### Scenario: There is no way to move anything

- **WHEN** the editing surface is inspected
- **THEN** it offers no means of dragging, dropping, re-nesting, or otherwise moving a part of the
  document, and any such capability offered by a dependency is both declined and unreachable

#### Scenario: No field accepts a presentational property

- **WHEN** the editable fields' accepted properties are inspected
- **THEN** none of them accepts a style, class name, colour, dimension, or layout property

#### Scenario: There is no drop target

- **WHEN** the editable template tree is inspected
- **THEN** no node in it is a container that accepts dropped components

#### Scenario: A candidate cannot reorder sections

- **WHEN** the designer is open
- **THEN** it offers no control that moves, adds, or removes a section

#### Scenario: A field is known by its path

- **WHEN** the editing surface addresses a field — to read it, write it, or select it
- **THEN** it does so by that field's path in the structured resume, not by an identifier the
  editing mechanism allocated
