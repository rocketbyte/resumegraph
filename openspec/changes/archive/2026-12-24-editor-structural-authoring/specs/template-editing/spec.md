## MODIFIED Requirements

### Requirement: Bullets are the one list whose length the candidate controls

Within an experience entry, the candidate SHALL be able to add a bullet and remove a bullet.

Removing the **last remaining** bullet SHALL be refused, and the refusal SHALL be visible and
explained rather than silent, so that an entry can never render with no bullets.

The candidate SHALL additionally be able to **append an entry** to a listed section, to **declare a
custom section**, and to **remove an entry they themselves added** — governed by the requirement
below. They SHALL NOT be able to remove an entry the writer produced.

#### Scenario: A bullet can be added and removed

- **WHEN** a candidate adds a bullet to an entry that has three
- **THEN** the entry has four, and removing one returns it to three

#### Scenario: The last bullet cannot be removed

- **WHEN** a candidate attempts to remove the only bullet in an entry
- **THEN** the removal is refused and the reason is shown

#### Scenario: A writer-produced role cannot be removed

- **WHEN** a candidate views an experience entry that came from the writer
- **THEN** no control removes it, and the document keeps every role the score was derived against

### Requirement: The editor presents no palette, no layout controls, and no style controls

An editable node SHALL refuse every movement: it SHALL NOT be draggable, SHALL NOT be a drop
target, and SHALL NOT be movable into or moved out of.

Beyond that refusal, an editable node SHALL expose **no presentational surface at all**: it SHALL
NOT accept a style, class, colour, size, spacing, or layout property, and SHALL NOT be a drop
target. All typography, spacing, and page geometry SHALL come from the template.

The editor SHALL present no component palette, no layout controls, no style controls, and no means
of **reordering** a section.

Structural authoring SHALL be offered as **named actions** — add an entry, add a section, remove an
added entry — and never as drag-and-drop, so that the set of documents a candidate can produce
remains exactly the set the templates can render. Nodes a candidate authors SHALL be locked on the
same terms as nodes the writer produced.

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
- **THEN** it offers no control that moves a section

#### Scenario: An authored entry is as locked as a written one

- **WHEN** a candidate appends an entry and the resulting nodes are inspected
- **THEN** they declare the same movement refusals and accept the same bounded properties as the
  nodes the writer produced

## ADDED Requirements

### Requirement: A candidate may state history the interview did not ask about

The candidate SHALL be able to append an entry to a listed section, and to declare a custom section
with its own heading. The interview is bounded to the gaps between one resume and one posting, so it
cannot be the only route by which a true fact reaches the document.

Every such addition SHALL be recorded as **candidate-authored**, and that authorship SHALL be
carried in the stored document rather than inferred from the absence of a writer record. The
product's guarantee is that **the writer never states what it cannot ground**; marking authorship
is what keeps that guarantee checkable once a document contains both kinds of content.

An appended entry SHALL take the same shape as a written one and SHALL be edited through the same
locked nodes. The pipeline's output schema SHALL NOT be able to express a custom section, so a
custom section can only ever have come from a candidate.

#### Scenario: An appended role is marked as authored by the candidate

- **WHEN** a candidate appends an experience entry and the document is saved
- **THEN** the stored overlay records the entry as candidate-authored

#### Scenario: A custom section carries its heading and entries

- **WHEN** a candidate declares a section titled "Volunteering" with two entries
- **THEN** the rendered document shows that heading with those two entries, after the sections the
  template knows

#### Scenario: The writer cannot produce a custom section

- **WHEN** the pipeline's resume output schema is inspected
- **THEN** it has no field in which a custom section can be expressed

#### Scenario: An added entry can be removed again

- **WHEN** a candidate removes an entry they added earlier in the same document
- **THEN** it is gone from the document and from the stored overlay

### Requirement: Text may carry a link that survives export

An editable text field SHALL accept an optional link target, so that a word such as "GitHub" reaches
an employer as something they can follow rather than as text they must retype.

The link target SHALL be validated in the framework-free domain layer and SHALL be restricted to the
`http` and `https` schemes. Validation SHALL parse the value rather than test its prefix, so that
obfuscated and percent-encoded scheme spoofing is refused. A value that fails validation SHALL be
**refused visibly** rather than silently discarded, so a candidate is never left with a word that
looks linked and is not.

A linked field SHALL render as an anchor carrying its target, and SHALL do so in the print
rendering, so that exporting the document to PDF produces a link the reader can click. Rendered
anchors SHALL disclaim their opener.

The link SHALL apply to the whole field. Linking part of a sentence is out of scope.

#### Scenario: A rejected scheme never reaches the document

- **WHEN** a candidate supplies a `javascript:` target, however it is encoded
- **THEN** the value is refused and explained, and no anchor is rendered

#### Scenario: A linked field is an anchor in the printed document

- **WHEN** a field carrying a valid target is rendered for print
- **THEN** the print output contains an anchor with that target, so the exported PDF carries a
  followable link

#### Scenario: The plain-text export keeps the address

- **WHEN** a document containing a linked field is exported as ATS-safe plain text
- **THEN** the address is present as text, because a plain-text resume cannot carry an annotation
