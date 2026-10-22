## MODIFIED Requirements

### Requirement: The gap itself is the control

The control that adds space above a section or an entry SHALL be **the gap it acts on**: a target in
the document, at the position the space will appear, rather than a field in a panel that names a
region by word.

Spacing is STRUCTURAL — it belongs to the document rather than to whichever component happens to sit
below it. The control SHALL live in the container's rail (see "Containers carry one floating rail"),
beside the sheet and never on the page itself, and SHALL be discoverable by pointing at or focusing
the container. Nothing SHALL be drawn beside the sheet for a container nobody is pointing at. The gap
itself SHALL be drawn only while the control is pointed at or used, and the control SHALL say what
it will do before it is used.

The space SHALL be held OUTSIDE the component it sits above, so that adding space does not change
that component's own box, its outline, or anything else about how it is drawn. A gap between two
parts of a document belongs to the document, not to the part below it.

Neither the space nor its control SHALL introduce an element the document would not otherwise have.
A resume being edited and the same resume being previewed or exported SHALL have the same structure,
so that the two cannot lay out differently — an element present only while editing changes what the
template's own selectors match, and the document on screen then stops being the document that gets
sent.

It SHALL be reachable and operable from the keyboard, so that adjusting a gap is not a mouse-only
capability — the same rule `editor-usability` states for every other affordance in the document.

A drag SHALL last exactly as long as the press. It SHALL end wherever the pointer is released,
including outside the control and outside the window, and SHALL NOT continue to change the document
once nothing is held. It SHALL follow the pointer at the pointer's own rate — the distance the hand
travels is the distance the gap opens — and SHALL be able to return a gap to nothing.

It SHALL be **chrome**: absent from the printed page and from the exported document, and absent from
every surface that only displays a resume. The **space** it records is part of the document and
SHALL print; the handle that sets it SHALL NOT.

Adjusting it SHALL move the content below by the space added, and SHALL change nothing else about the
document.

#### Scenario: A gap is adjusted where it is

- **WHEN** a candidate drags the space control in a section's rail
- **THEN** the gap above that section is shown and grows, and everything below moves down by the
  space it records

#### Scenario: The capability is found by pointing at a container

- **WHEN** a candidate points at a section or an entry
- **THEN** its rail appears beside the sheet with the space control, and nothing is drawn on the page
  itself

#### Scenario: The component below a gap is unchanged by it

- **WHEN** a candidate adds space above a role
- **THEN** the gap above it grows and the role is drawn exactly as it was, at the same size

#### Scenario: Editing adds no structure

- **WHEN** the document being edited is compared with the same document being previewed
- **THEN** nothing stands between a section and its entries in one that does not in the other

#### Scenario: A drag ends with the press

- **WHEN** a candidate releases the pointer anywhere, including away from the control
- **THEN** the gap stops changing, and moving the pointer afterwards changes nothing

#### Scenario: A gap can be closed by dragging it back

- **WHEN** a candidate drags a gap back past where it started
- **THEN** the gap returns to nothing and the document stores none

#### Scenario: A gap is adjusted from the keyboard

- **WHEN** a candidate focuses the control in a gap and presses an arrow key
- **THEN** the space changes by one step

#### Scenario: The handle does not print

- **WHEN** the document is printed or exported
- **THEN** the recorded space is present and no handle is drawn

#### Scenario: No control accepts a free value

- **WHEN** the styling controls are inspected
- **THEN** each offers a fixed set of named values, and none accepts a typed measurement or a free
  colour

#### Scenario: Adjusting is reversible

- **WHEN** a candidate changes a styling value and returns it to what it was
- **THEN** the document reports no unsaved change from it

## ADDED Requirements

### Requirement: Containers carry one floating rail

A container SHALL offer its actions in a single vertical rail, beside the sheet and centred on the
container's vertical middle. Containers are sections and entry-shaped items: a role, a
qualification, a skills group, a custom section or its entry. The rail SHALL appear, faintly, when
the container is pointed at. It SHALL be at full strength when the container is selected, when
focus is inside it, while one of its controls is being used, and while it is itself pointed at.

The rail SHALL hold the container's space control and, for an entry, its reordering, moving, adding
and removing actions, each named for assistive technology by what it does and to which item. It SHALL
be chrome: absent from print and export, adding no layout, and moving nothing in the document by
appearing.

Only the rails of containers that are pointed at, focused or selected SHALL exist. A document SHALL
NOT carry a control for every gap at rest.

Bullets and inline items SHALL keep their compact toolbar, shown when they are selected.

#### Scenario: Pointing shows a faint rail

- **WHEN** a candidate points at a role
- **THEN** a rail appears beside the sheet at the role's vertical middle, faint, and no other role
  has one

#### Scenario: Selecting makes it solid

- **WHEN** the candidate selects that role
- **THEN** its rail is at full strength and offers moving, adding and removing it, and changing the
  space above it

#### Scenario: The rail follows a drag out of its container

- **WHEN** the candidate drags the space control past the edge of the container
- **THEN** the rail stays until the drag ends

#### Scenario: Nothing is drawn at rest

- **WHEN** the document is opened and nothing is pointed at, focused or selected
- **THEN** no rail and no space control is drawn beside the sheet
