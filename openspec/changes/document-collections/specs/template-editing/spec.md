## ADDED Requirements

### Requirement: Authoring is offered per collection, in the document

Every collection the domain declares as `many` SHALL offer the same authoring affordance in the
same place: add an item, remove an item the candidate added, and move an item within its
collection. A collection declared `one` SHALL offer no add control at all.

The affordances SHALL be **chrome**: drawn outside the document's flow, so that revealing them
cannot move a line of the document or change where a page breaks; and absent from print.

Authoring SHALL NOT be a fixed list of named actions in a side panel. A control SHALL sit with the
collection it operates on, so that a candidate who can see a section can act on it.

Every authoring operation SHALL be reachable from the keyboard.

#### Scenario: The summary offers no addition

- **WHEN** a candidate selects the professional summary
- **THEN** no control offers to add a second one, because the collection's arity is `one`

#### Scenario: Every many-collection offers the same operations

- **WHEN** a candidate selects an entry in any repeatable section — experience, education, a
  skills group, a certification, or an entry in a section they declared
- **THEN** the same add, remove and move affordances are offered, in the same place

#### Scenario: Revealing a control moves nothing

- **WHEN** the authoring controls appear for a selected collection
- **THEN** no block in the document changes position, and the page count is unchanged

#### Scenario: The controls do not print

- **WHEN** the document is printed or exported
- **THEN** no authoring control appears in the output

### Requirement: The document shows what can be changed, before anything is clicked

An editable document SHALL make its customisable regions visible at rest. Every item of every
collection SHALL be outlined, distinctly from the document's own rules and borders, so that a
candidate learns the résumé can be restructured without being told so in prose.

Selecting a region SHALL reveal **what can be done to it**: the region SHALL be named, and the
operations available on it — reorder, add, remove or hide — SHALL be presented together, attached
to that region. Exactly one region SHALL be presented this way at a time.

Selecting a region SHALL additionally distinguish the **fields inside it** that can be typed into,
so that the answer to "what can I change here" is given by one click rather than by hunting with
a pointer.

None of this SHALL alter the document's layout. Outlines SHALL NOT occupy space, and the presented
operations SHALL NOT sit in the document's flow — a page break SHALL fall in the same place
whether a region is selected or not, because that break is what the export renders against.

A control that cannot be used SHALL be shown and explained rather than hidden.

Motion SHALL be an enhancement only: every affordance SHALL be fully usable with animation
disabled, and SHALL honour a reduced-motion preference.

A document that is only being read SHALL show none of it — no outline, no region name, no
operations, and no editing cursor.

#### Scenario: The document reads as editable at rest

- **WHEN** a candidate opens the editor and clicks nothing
- **THEN** every role, qualification, skills group and authored entry is visibly marked as a region
  they can act on

#### Scenario: Selecting a region says what it is and what can be done

- **WHEN** a candidate clicks a role
- **THEN** that role is named, and the actions available on it — move, add, hide — are presented
  attached to it, while no other region presents any

#### Scenario: Selecting a region shows which parts are typeable

- **WHEN** a region is selected
- **THEN** the fields within it are distinguished from the text around them

#### Scenario: The page breaks in the same place either way

- **WHEN** a region is selected and then deselected
- **THEN** no block of the document has moved and the page count is unchanged

#### Scenario: A read-only résumé offers nothing

- **WHEN** a saved résumé is displayed outside the editor, or rendered for export
- **THEN** it carries no outline, no region name, no action, and no editing cursor

### Requirement: A writer-produced entry is hidden, never deleted

The candidate SHALL be able to hide an entry the writer produced. A hidden entry SHALL be recorded
in the overlay, SHALL be absent from the rendered document and from every export, and SHALL be
restorable by the candidate.

The system SHALL NOT delete writer-produced content. The match score, the requirement audit and
`still_missing[]` are derived against what the writer produced; a derivation SHALL remain able to
distinguish an entry that was hidden from one that never existed.

#### Scenario: Hiding removes an entry from the document

- **WHEN** a candidate hides an experience entry the writer produced
- **THEN** it is absent from the document and from the export, and the writer's own result is
  unchanged

#### Scenario: Hiding is reversible

- **WHEN** a candidate restores a hidden entry
- **THEN** it returns with its content and with every edit they had made to it

### Requirement: Reordering is bounded, and flagged when it contradicts the rulebook

Reordering SHALL be permitted only **within** a collection. Nothing SHALL be movable between
collections, into a section it does not belong to, or to a position on the page.

Where the knowledge base states an ordering rule for a section — reverse-chronological experience —
an ordering that contradicts it SHALL be permitted and **flagged**, with the cost stated. It SHALL
NOT be silently refused, and it SHALL NOT be silently accepted.

The check SHALL be a pure function in `libs/core`, so the editor and any later reviewer read one
definition.

#### Scenario: An entry cannot leave its collection

- **WHEN** a candidate moves an experience entry
- **THEN** the only positions it can occupy are positions within the experience section

#### Scenario: An out-of-order experience is flagged

- **WHEN** a candidate orders their experience so it is no longer reverse-chronological
- **THEN** the ordering is applied and the candidate is told it contradicts the ATS rule the
  product follows

## MODIFIED Requirements

### Requirement: An edit is stored as a domain overlay, never as an editor tree

What persists SHALL be a domain overlay of `ResumeObject` field paths and structural operations,
never the editor's node tree, so that a stored document is independent of any editor library.

The overlay SHALL be stored beside — never over — the writer's output, so that the grounding
record survives and an edit is reversible by dropping the overlay.

A replacement SHALL be stored only where its path addresses the writer's own resume. A value the
candidate typed into an entry **they added** SHALL be folded into that addition's own content, so
that it is preserved without being addressed by a position the base does not have.

Saving SHALL NOT discard a value the candidate can see in the document. A field the editor renders
as editable SHALL round-trip through save and reload with the text the candidate left in it.

#### Scenario: An untouched document stores nothing

- **WHEN** a candidate opens the editor and saves without typing
- **THEN** the stored overlay is empty

#### Scenario: Text typed into an added entry survives a reload

- **WHEN** a candidate adds an experience entry, types a company, a title and a bullet into it, and
  saves
- **THEN** reopening the document shows exactly what they typed, and the export contains it

#### Scenario: A replacement is never stored against a position the base lacks

- **WHEN** the overlay produced by a save is inspected
- **THEN** no replacement addresses an index beyond the writer's own array

### Requirement: Bullets are the one list whose length the candidate controls

**Every** collection the domain declares as `many` SHALL be a list whose length the candidate
controls, and bullets SHALL be one of them rather than the exception.

Within any such collection the candidate SHALL be able to add an item, remove an item they
themselves added, hide an item the writer produced, and move an item within the collection.

Where a collection declares a minimum length, removing the last item SHALL be refused, and the
refusal SHALL be visible and explained rather than silent — an experience entry SHALL never render
with no bullets.

For a **bullet**, the handle that reorders it SHALL occupy the place its marker occupies, so that
revealing it costs the row no height and moves no text. Its add and remove SHALL be revealed by
pointing at the bullet rather than by selecting the list, so that a candidate discovers them
without first having to know they exist. All three SHALL be reachable by keyboard.

The candidate SHALL NOT be able to delete an item the writer produced; that operation is hiding,
and it is governed above.

#### Scenario: A bullet can be added and removed

- **WHEN** a candidate adds a bullet to an entry that has three
- **THEN** the entry has four, and removing one returns it to three

#### Scenario: The last bullet cannot be removed

- **WHEN** a candidate attempts to remove the only bullet in an entry
- **THEN** the removal is refused and the reason is shown

#### Scenario: A bullet's handle stands where its marker stands

- **WHEN** a candidate points at a bullet
- **THEN** the marker gives its place to a drag handle, the row does not change height, and no text
  to the right of it moves

#### Scenario: A bullet's add and remove appear with the pointer

- **WHEN** a candidate points at a bullet
- **THEN** adding a bullet below it and removing it are both offered, without the list having to be
  clicked into first

#### Scenario: A skills group can be added

- **WHEN** a candidate adds a skills group
- **THEN** it appears in the document with guidance in its fields and nothing stored until they
  type

### Requirement: The design is unreachable from the editor

An editable node SHALL expose no presentational surface: it SHALL NOT accept a style, class,
colour, size, spacing, or layout property, and all typography, spacing and page geometry SHALL
come from the template.

The editor SHALL present no component palette, no layout controls, and no style controls beyond
the bounded document style and per-field formatting the catalog defines.

**Reordering within a collection is permitted**, and is expressed as a stored ordering of a known
list. It SHALL NOT be expressed as a drop target: no node SHALL become a canvas, nothing SHALL be
droppable into anything, and no item SHALL be movable between collections. The set of documents a
candidate can produce SHALL remain exactly the set the templates can render.

Where dragging is offered as a way to reorder, it SHALL be one presentation over the same
operation the keyboard and the move controls invoke, and the document SHALL be fully authorable
without it.

#### Scenario: No node accepts a presentational property

- **WHEN** the registered editable nodes' accepted properties are inspected
- **THEN** none of them accepts a style, class name, colour, dimension, or layout property

#### Scenario: There is no drop target

- **WHEN** the editable template tree is inspected
- **THEN** no node in it is a container that accepts dropped components

#### Scenario: Reordering works without a pointer

- **WHEN** a candidate reorders a section using only the keyboard
- **THEN** the resulting document is identical to the one dragging would have produced
