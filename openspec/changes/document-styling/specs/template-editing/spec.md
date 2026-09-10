## ADDED Requirements

### Requirement: The candidate can adjust spacing and accent from the catalog

The editor SHALL offer controls for the document's **density**, its **accent colour**, and the
**space above a section** — each populated from the curated sets in the domain layer, so no value is
reachable that the product has not vetted.

The control that changes a **section's** spacing SHALL be presented with that section, not only in a
global bar, so that adjusting one section does not require selecting it somewhere else first.

No control SHALL accept a typed measurement, a free colour, or any other unbounded value. A control
MAY be operated by dragging, provided every position it can be dragged to is a value from the curated
set — a drag is a way of _choosing_ a step, never a way of typing a measurement.

Adjusting spacing or accent SHALL participate in the document's unsaved state exactly as a text edit
does, and SHALL be reversible by returning the control to its previous value.

#### Scenario: Spacing and accent are adjustable

- **WHEN** a candidate changes the document's density or accent, or the space above a section
- **THEN** the document updates and the change is part of its unsaved state

#### Scenario: Section spacing is adjusted on the section

- **WHEN** a candidate wants to open up one section
- **THEN** the control to do so is presented with that section

### Requirement: The gap itself is the control

The control that adds space above a section or an entry SHALL be **the gap it acts on**: a target in
the document, at the position the space will appear, rather than a field in a panel that names a
region by word.

Spacing is STRUCTURAL — it belongs to the document rather than to whichever component happens to sit
below it — so the control SHALL be discoverable without being hunted for. At rest it SHALL draw a
marker BESIDE the sheet and nothing on the page itself: a capability nobody can see is a capability
nobody uses, and a résumé with furniture drawn between its parts reads as a form rather than as the
candidate's own document. The gap itself SHALL be drawn only when the pointer approaches, and the
control SHALL say what it will do before it is used.

The space SHALL be held OUTSIDE the component it sits above, so that adding space does not change
that component's own box, its outline, or anything else about how it is drawn. A gap between two
parts of a document belongs to the document, not to the part below it.

Neither the space nor its control SHALL introduce an element the document would not otherwise have.
A résumé being edited and the same résumé being previewed or exported SHALL have the same structure,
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
every surface that only displays a résumé. The **space** it records is part of the document and
SHALL print; the handle that sets it SHALL NOT.

Adjusting it SHALL move the content below by the space added, and SHALL change nothing else about the
document.

#### Scenario: A gap is adjusted where it is

- **WHEN** a candidate brings the pointer near the gap above a section
- **THEN** a control appears in that gap, and dragging it moves everything below down by the space it
  records

#### Scenario: The capability is visible before it is used

- **WHEN** a candidate opens a document they have not edited
- **THEN** each adjustable gap is marked beside the sheet, and nothing is drawn on the page itself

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

### Requirement: A theme restyles the document in one action

The editor SHALL offer **themes**: named presets that set the document's typeface, ink, accent and
density together, so a candidate can restyle the document without making four separate decisions.

Applying a theme SHALL write **concrete values** into the document's style. The theme itself SHALL
NOT be stored, so a document's appearance never depends on a definition that could change after it
was saved.

After applying a theme, every individual control SHALL remain adjustable, and adjusting one SHALL
NOT revert the others.

Applying a theme SHALL be reversible by the editor's undo.

#### Scenario: One action restyles the document

- **WHEN** a candidate applies a theme
- **THEN** the document's typeface, ink, accent and density all change to that theme's values

#### Scenario: The theme is not what is stored

- **WHEN** a document styled by a theme is inspected
- **THEN** it holds concrete typeface, ink, accent and density values, and no theme identifier

#### Scenario: A theme is a starting point, not a lock

- **WHEN** a candidate applies a theme and then changes the typeface
- **THEN** the typeface changes and the theme's other values remain

### Requirement: The style panel is a list of controls, not a page of prose

The controls that style a document SHALL be readable as a list: one row per control, their labels
aligned to a common column, and groups separated by less space than the panel spends between
sections. A candidate opens this panel to change something, and a panel whose height is mostly
explanation makes them scroll past what they came for.

Each group's explanation SHALL be available and SHALL NOT be permanently drawn. It explains a
control the first time it is met and repeats itself on every visit afterwards, so it belongs behind
a disclosure the candidate opens — with an expanded state a screen reader can report, and not as a
tooltip, which cannot be reached by touch and disappears the moment the pointer moves toward what
it describes.

Guidance that stops being drawn SHALL survive as an accessible name, so nothing is lost to a screen
reader or to a pointer that hovers.

#### Scenario: A section's explanation is folded away

- **WHEN** a candidate opens the style panel
- **THEN** each group shows its controls, and its explanation only after they ask for it

#### Scenario: What is no longer printed is still announced

- **WHEN** guidance is folded away from a control that used to print it
- **THEN** that control still carries it as its accessible name

### Requirement: The typeface catalog offers more than one look

The typefaces on offer SHALL cover more than one typographic register, so that choosing between
them changes how the résumé reads rather than only what the typeface is called.

Each SHALL be drawn in its own face where it is chosen. A list of names set in the interface's own
font asks the candidate to already know what each one looks like.

Every entry SHALL be backed by font files the product ships, in the four styles the templates set.
An entry without them is a document drawn in whatever the reader happens to have installed.

#### Scenario: A typeface is chosen by looking

- **WHEN** a candidate opens the typeface picker
- **THEN** each name is drawn in the face it names

#### Scenario: The picker offers the catalog and nothing else

- **WHEN** the typeface picker is drawn
- **THEN** it offers exactly the entries the domain catalog declares
