## ADDED Requirements

### Requirement: An edit is stored as a domain overlay, never as an editor tree

The persisted result of editing SHALL be a **presentation**: a template identifier plus a **list of
edits**, each naming a path into the structured resume and carrying the whole replacement value at
that path. A path SHALL appear at most once, since two replacements of one field is an ambiguity
rather than an ordering question.

The overlay SHALL be a list rather than a keyed map, so that a store which merges documents cannot
resurrect an edit the candidate removed.

The presentation SHALL be defined and validated in the framework-free domain layer. The editor
library's serialized node tree SHALL NOT be persisted, transmitted to the API, or stored, so that
no stored document depends on a front-end library's component names or internal format.

An edit SHALL be recorded only where the value differs from the resume the writer produced; a
field the candidate did not change SHALL be absent from the overlay.

#### Scenario: Only changed fields are stored

- **WHEN** a candidate edits one bullet list and saves
- **THEN** the stored presentation holds exactly one edit, naming that bullet list's path

#### Scenario: Reverting a field removes its edit

- **WHEN** a candidate edits a field, saves, restores the writer's original wording, and saves again
- **THEN** the stored presentation no longer holds an edit for that field

#### Scenario: One field cannot be edited twice in one presentation

- **WHEN** a presentation names the same path in two edits
- **THEN** it is rejected

#### Scenario: An unchanged document stores no edits

- **WHEN** a candidate opens the designer and saves without typing
- **THEN** the stored presentation holds a template identifier and no edits

#### Scenario: The stored shape names no component

- **WHEN** a stored presentation is inspected
- **THEN** it contains only a template identifier, resume field paths, and their values — no
  component name, node identifier, or editor-internal key

### Requirement: The overlay is template-independent

A stored presentation SHALL remain valid and SHALL apply unchanged when the template identifier
changes, because its paths name the resume's own fields rather than any template's structure.

Changing a template SHALL preserve every edit already made.

#### Scenario: Edits survive a template change

- **WHEN** a candidate edits text, switches to a different template, and saves
- **THEN** every edit is still present and applies in the new template

### Requirement: Applying an overlay is pure, validated, and non-destructive

The domain layer SHALL provide a pure function that applies a presentation's edits to a resume
object and yields a new resume object. It SHALL make no I/O and no model call.

The result SHALL be validated against the resume schema; edits that would produce an invalid
resume SHALL be refused rather than stored.

The value at a path SHALL be **replaced whole**, not merged, so that a list the candidate
shortened is shortened and a list they lengthened is lengthened.

A path that cannot be resolved against the resume — an unknown field, an index beyond the array's
length, a container that does not exist — SHALL be **skipped**, leaving the rest of the overlay
applied, so that a resume can always be opened even after the schema it was written against has
moved on.

Paths that would traverse an object's prototype SHALL be rejected.

The writer's original resume object SHALL NOT be modified by applying an overlay.

#### Scenario: A replaced list is replaced, not merged

- **WHEN** an overlay replaces a four-bullet list with a two-bullet list
- **THEN** the applied resume has exactly two bullets at that path

#### Scenario: An unresolvable path is skipped

- **WHEN** an overlay names a field that no longer exists alongside a field that does
- **THEN** the existing field's edit is applied and the unresolvable one is ignored, without error

#### Scenario: A prototype-traversing path is rejected

- **WHEN** an overlay path contains a prototype-reaching segment
- **THEN** it is rejected and no property outside the resume object is written

#### Scenario: An edit that breaks the schema is refused

- **WHEN** an edit would empty a field the resume schema requires
- **THEN** the presentation is refused and nothing is stored

#### Scenario: The model's output is left intact

- **WHEN** an overlay is applied
- **THEN** the run's tailored result still holds exactly the resume object the writer produced

### Requirement: The design is unreachable from the editor

Every node in an editable template tree SHALL refuse to be dragged, dropped into, moved into, or
moved out of.

Beyond that refusal, an editable node SHALL expose **no presentational surface at all**: it SHALL
NOT accept a style, class, colour, size, spacing, or layout property, and SHALL NOT be a drop
target. All typography, spacing, and page geometry SHALL come from the template.

The editor SHALL present no component palette, no layout controls, no style controls, and no
means of reordering, adding, or removing a section.

#### Scenario: Every node refuses movement

- **WHEN** the registered editable nodes are inspected
- **THEN** each one declares that it cannot be dragged, cannot be dropped into, cannot be moved
  in, and cannot be moved out

#### Scenario: No node accepts a presentational property

- **WHEN** the registered editable nodes' accepted properties are inspected
- **THEN** none of them accepts a style, class name, colour, dimension, or layout property

#### Scenario: There is no drop target

- **WHEN** the editable template tree is inspected
- **THEN** no node in it is a container that accepts dropped components

#### Scenario: A candidate cannot reorder sections

- **WHEN** the designer is open
- **THEN** it offers no control that moves, adds, or removes a section

### Requirement: Selecting a field reveals editing without moving the document

Editable text SHALL render as plain document text when it is not selected, and SHALL become
editable in place when the candidate selects it.

Becoming editable SHALL NOT change the field's box: the same font, size, line height, spacing and
width apply in both states, so the on-screen document is the same document before and after a
click. Editing controls SHALL be placed outside the document's own flow.

Text that wraps in the document SHALL remain able to wrap while it is being edited.

#### Scenario: Selection does not shift the layout

- **WHEN** a candidate selects a field
- **THEN** the position and height of every other element in the document are unchanged

#### Scenario: A long bullet stays wrapped while edited

- **WHEN** a candidate edits a bullet whose text wraps to more than one line
- **THEN** the editing field wraps to the same number of lines rather than truncating to one

#### Scenario: Unselected text is ordinary document text

- **WHEN** no field is selected
- **THEN** the document renders as semantic text with no input chrome

### Requirement: Bullets are the one list whose length the candidate controls

Within an experience entry, the candidate SHALL be able to add a bullet and remove a bullet.

Removing the **last remaining** bullet SHALL be refused, and the refusal SHALL be visible and
explained rather than silent, so that an entry can never render with no bullets.

The candidate SHALL NOT be able to add or remove a job, a school, a skill group, or a section:
those are claims about their history, which the product grounds through the interview rather than
through free typing.

#### Scenario: A bullet can be added and removed

- **WHEN** a candidate adds a bullet to an entry that has three
- **THEN** the entry has four, and removing one returns it to three

#### Scenario: The last bullet cannot be removed

- **WHEN** an entry has exactly one bullet
- **THEN** the remove control is present but disabled, and states why

#### Scenario: Structural additions are not offered

- **WHEN** the designer is open
- **THEN** it offers no control that adds a job, a school, or a skill group

### Requirement: The candidate is told when work is unsaved

Saving SHALL be an explicit action. The designer SHALL indicate whether the document has unsaved
changes, whether a save is in progress, and whether the last save succeeded or failed.

Leaving the designer with unsaved changes SHALL warn before the work is lost.

Switching template with unsaved changes SHALL carry those changes into the new template rather
than discarding them.

#### Scenario: A failed save is reported, not swallowed

- **WHEN** saving fails
- **THEN** the designer says so and the document still holds the candidate's edits

#### Scenario: Leaving with unsaved edits warns first

- **WHEN** a candidate navigates away with unsaved changes
- **THEN** they are warned before the changes are lost

#### Scenario: Switching template keeps unsaved typing

- **WHEN** a candidate types, then switches template without saving
- **THEN** the typing is present in the new template

### Requirement: Editing makes no model call

The designer SHALL NOT call any language model. It SHALL offer no rewriting, suggestion, or
generation affordance, so that editing a resume has no per-interaction token cost and introduces
no text the product cannot ground.

#### Scenario: No model is called while editing or saving

- **WHEN** a candidate edits a resume and saves it
- **THEN** no model call is made
