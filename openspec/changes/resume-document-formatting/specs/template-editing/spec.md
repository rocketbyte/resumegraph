## MODIFIED Requirements

### Requirement: The design is not arbitrarily addressable

Every node in an editable template tree SHALL refuse to be dragged, dropped into, moved into, or
moved out of, and SHALL NOT be a drop target.

An editable node SHALL expose **no arbitrary presentational surface**: it SHALL NOT accept a style
object, a class name, a dimension, a spacing value, a raw font, or a raw colour. It MAY accept
**bounded formatting values drawn from the catalog** — a boolean emphasis, a named alignment, a
named ink — whose meaning is decided by the template's stylesheet rather than by the caller.

All typography, spacing, margins, and page geometry SHALL remain the template's. The editor SHALL
present no control that moves, adds, removes, resizes, or reorders a section.

#### Scenario: Every node refuses movement

- **WHEN** the registered editable nodes are inspected
- **THEN** each one declares that it cannot be dragged, cannot be dropped into, cannot be moved
  in, and cannot be moved out

#### Scenario: No node accepts an unbounded presentational property

- **WHEN** the registered editable nodes' accepted properties are inspected
- **THEN** none of them accepts a style object, class name, dimension, spacing, raw font, or raw
  colour value

#### Scenario: Formatting properties are drawn from the catalog

- **WHEN** a node accepts an alignment or an ink
- **THEN** its accepted values are exactly those the catalog defines, and a value outside them is
  rejected

#### Scenario: A candidate cannot reorder sections

- **WHEN** the designer is open
- **THEN** it offers no control that moves, adds, or removes a section

## ADDED Requirements

### Requirement: The document carries a bounded style of its own

The domain SHALL define a **document style** — typeface, size scale, and ink — chosen from curated
sets defined as data in the framework-free layer.

The typeface SHALL be one of a vetted set whose every member satisfies the template's stated ATS
guarantees. The ink SHALL be one of a named palette. The scale SHALL be a **multiplier** on the
template's own type scale, bounded to a stated range, so that the size relationships the template
defines are preserved and a body size can never exceed a heading size.

There SHALL be no free-form colour input, no font upload, and no free numeric size, so that no
reachable combination contradicts the ATS guarantees the template advertises.

A resume with no stored style SHALL render in the template's own defaults.

#### Scenario: Every offered typeface is ATS-safe

- **WHEN** the typeface set is read
- **THEN** every entry maps to a commonly-available system stack, and none requires a downloaded
  font

#### Scenario: The scale preserves the template's proportions

- **WHEN** the scale is changed
- **THEN** every size in the document changes by the same factor, and their relative order is
  unchanged

#### Scenario: A scale outside the bounds is refused

- **WHEN** a style names a scale below the minimum or above the maximum
- **THEN** it is rejected and nothing is stored

#### Scenario: An unknown typeface or ink is refused

- **WHEN** a style names a typeface or ink that is not in the catalog
- **THEN** it is rejected and nothing is stored

#### Scenario: An undesigned resume uses the template's defaults

- **WHEN** a resume has no stored style
- **THEN** it renders exactly as the template defines, with no placeholder styling

### Requirement: A field can be emphasised, coloured, and aligned

The candidate SHALL be able to apply **emphasis, ink, and alignment to a selected field as a
whole**. Formatting SHALL NOT apply to a selection of words within a field, so that the stored
resume remains exactly the strings it holds today and every reader of that text — plain-text
copy-out, export, and ATS extraction — continues to read it unchanged.

A field's formatting SHALL be addressed by the same resume field path its text edits use, so that
formatting is template-independent and survives a template change.

Formatting SHALL be stored only where it differs from the template's own presentation; clearing a
field's formatting SHALL remove it rather than store an empty record.

The stored formatting SHALL be a list rather than a keyed map, so that a store which merges
documents cannot resurrect formatting the candidate cleared.

#### Scenario: Emphasis applies to the whole field

- **WHEN** a candidate selects a bullet and applies emphasis
- **THEN** the entire bullet is emphasised and no other field changes

#### Scenario: Formatting never enters the resume text

- **WHEN** a formatted resume's text is copied out
- **THEN** the text is identical to the same resume unformatted

#### Scenario: Formatting survives a template change

- **WHEN** a candidate formats a field and then switches template
- **THEN** the formatting is still applied to that field

#### Scenario: Clearing formatting removes it

- **WHEN** a candidate applies emphasis to a field and then removes it
- **THEN** the stored presentation holds no formatting record for that field

#### Scenario: An untouched document stores no formatting

- **WHEN** a candidate opens the designer and saves without formatting anything
- **THEN** the stored presentation holds no formatting records

### Requirement: The formatting controls report what is selected

The designer SHALL present its formatting controls as a toolbar above the document, grouped so
that document-wide controls are distinguishable from those acting on the selected field.

The controls acting on a field SHALL be **disabled with no field selected**, and SHALL reflect the
selected field's current formatting so that the candidate can see what is applied rather than
having to infer it.

Changing formatting SHALL mark the document unsaved by the same rule text edits do.

#### Scenario: Field controls are inert with nothing selected

- **WHEN** no field is selected
- **THEN** the emphasis, ink and alignment controls are disabled

#### Scenario: The toolbar shows the selected field's state

- **WHEN** a candidate selects a field that is emphasised and centred
- **THEN** the emphasis and centre controls are shown as active

#### Scenario: Formatting is unsaved work like any other

- **WHEN** a candidate changes formatting
- **THEN** the document reports unsaved changes, and saving stores the formatting
