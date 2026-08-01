## ADDED Requirements

### Requirement: The candidate can adjust spacing and accent from the catalog

The editor SHALL offer controls for the document's **density**, its **accent colour**, and the
**space above a section** — each populated from the curated sets in the domain layer, so no value is
reachable that the product has not vetted.

The control that changes a **section's** spacing SHALL be presented with that section, not only in a
global bar, so that adjusting one section does not require selecting it somewhere else first.

No control SHALL accept a typed measurement, a free colour, or any other unbounded value.

Adjusting spacing or accent SHALL participate in the document's unsaved state exactly as a text edit
does, and SHALL be reversible by returning the control to its previous value.

#### Scenario: Spacing and accent are adjustable

- **WHEN** a candidate changes the document's density or accent, or the space above a section
- **THEN** the document updates and the change is part of its unsaved state

#### Scenario: Section spacing is adjusted on the section

- **WHEN** a candidate wants to open up one section
- **THEN** the control to do so is presented with that section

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
