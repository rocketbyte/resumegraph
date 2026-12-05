## MODIFIED Requirements

### Requirement: The document carries a bounded style of its own

The domain SHALL define a **document style** — typeface, size scale and ink — from curated sets
defined as data in the framework-free layer. Every typeface SHALL satisfy the template's ATS
guarantees; every ink SHALL hold at least 4.5:1 contrast against white; the scale SHALL be a
bounded multiplier on the template's own type scale. There SHALL be no free colour input, no font
upload and no free numeric size. A resume with no stored style SHALL render in the template's own
defaults.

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

The candidate SHALL be able to apply **bold, italic, underline, a one-step size change, ink, and
alignment to a selected field as a whole**. Formatting SHALL NOT apply to a selection of words
within a field, so that the stored resume remains exactly the strings it holds today and every
reader of that text — plain-text copy-out, export, and ATS extraction — continues to read it
unchanged.

A field's formatting SHALL be addressed by the same resume field path its text edits use, so that
formatting is template-independent and survives a template change.

Formatting SHALL be stored only where it differs from the template's own presentation; clearing a
field's formatting SHALL remove it rather than store an empty record. The stored formatting SHALL
be a list rather than a keyed map.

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

#### Scenario: Italic, underline and a size step apply to the whole field

- **WHEN** a candidate selects a bullet and applies italic, underline and one step larger
- **THEN** the entire bullet is italic, underlined and one step larger, and no other field changes

### Requirement: The rail is the document's control column

The editor SHALL present every control governing the document's appearance in one column beside
it, as tabs: **templates**, and the document's **design** with the selected line's controls.
Structural controls, such as adding a section, SHALL sit in the document, not the rail. Selecting
a part SHALL bring forward the tab acting on it; deselecting SHALL NOT move the rail; a tab opened
deliberately SHALL stay until the selection changes. Changing tab SHALL NOT reflow the document.

#### Scenario: The controls are one column of tabs

- **WHEN** the editor opens
- **THEN** the templates and the design controls are in one column beside the document, reachable
  by a tab bar naming both

#### Scenario: Selecting a line brings its controls forward

- **WHEN** a candidate selects an editable part of the document
- **THEN** the rail shows the tab holding the controls that act on it, without the candidate
  operating the tab bar

#### Scenario: Deselecting leaves the rail alone

- **WHEN** a candidate's selection is cleared
- **THEN** the rail stays on the tab it was showing

#### Scenario: A deliberate tab choice is respected

- **WHEN** a candidate with a line selected opens the templates tab
- **THEN** it stays open until the selection changes

#### Scenario: Changing tab does not move the document

- **WHEN** the candidate switches between tabs of differing height
- **THEN** the document does not move, resize, or reflow

#### Scenario: Guidance sits with what it explains

- **WHEN** the editor opens with nothing selected
- **THEN** the instruction for formatting a line appears in the design tab, and no instructional
  line appears above the document

#### Scenario: Adding a section happens in the document

- **WHEN** a candidate wants a new section
- **THEN** the control to add it is after the document's last page, and the rail offers none

## ADDED Requirements

### Requirement: The document style offers typographic presets

The document style SHALL offer letter spacing, line height, heading typeface, heading case and
heading weight, each as a named preset from the framework-free layer and each absent unless
chosen. A preset SHALL apply in every template, and a document that chose none SHALL render as its
template defines.

#### Scenario: A preset applies only once chosen

- **WHEN** a candidate chooses wide letter spacing and uppercase headings
- **THEN** the document's text is tracked wider and its section headings are uppercase, in any
  template

#### Scenario: A preset outside the catalog is refused

- **WHEN** a style names a letter spacing, line height, heading case or weight that is not in the
  catalog
- **THEN** it is rejected and nothing is stored

### Requirement: The document style offers a size for each role

The document style SHALL offer a size for the name, for the section headings and for the body
text, each a bounded, stepped multiplier on the template's own size for that role, alongside the
overall scale. Each SHALL be absent unless chosen, and SHALL change only its own role.

#### Scenario: Headings grow without the body

- **WHEN** a candidate raises the section headings' size
- **THEN** the section headings are larger and the body text is unchanged

#### Scenario: A role size outside its bounds is refused

- **WHEN** a style names a role size beyond its bounds
- **THEN** it is rejected and nothing is stored

### Requirement: Typefaces are chosen from a searchable catalog

The editor SHALL offer every typeface in the catalog in one list, grouped by kind, each drawn in
itself, filtered by what the candidate types. Every entry SHALL ship with the library, so the
document draws the same on screen and in its export.

#### Scenario: Finding a typeface by name

- **WHEN** a candidate types part of a typeface's name in the font list
- **THEN** the list shows only the typefaces whose names match, and choosing one sets the document
  in it
