## MODIFIED Requirements

### Requirement: The document is presented as discrete pages

A rendered resume SHALL be shown as **separate sheets at the template's stated page size**, with a
visible gap between them, rather than as one continuous column. Each sheet SHALL be identifiable by
its position in the document.

Content that would cross a page boundary SHALL be moved whole onto the following sheet rather than
split across the gap, applying the same rule the template's print stylesheet applies — so that
where a page ends on screen is where it ends on paper.

The number of sheets SHALL follow the content: it SHALL grow when the document grows, when the
size scale increases, and shrink when either reduces.

Pagination SHALL be derived from the content. The candidate SHALL NOT be able to insert, move, or
delete a page break.

Pagination SHALL NOT alter the document's content, its order, or any stored value — it SHALL be
presentation only, and a resume whose pagination has not been measured SHALL still render its
content in full.

Measuring pagination SHALL be **coalesced**: however many changes arrive within one frame, the
document SHALL be measured at most once for them. Measurement SHALL be **skipped entirely** when
nothing that can affect where a page ends has changed since the last measurement, so that an edit
which does not change the document's height costs no re-measurement.

Coalescing SHALL NOT leave the reader looking at an unpaginated document: the first measurement of
a document, and any measurement caused by a change of template or of document style, SHALL be
applied before the document is painted.

Measurement SHALL terminate. A document whose layout does not settle SHALL end in a bounded number
of passes and SHALL render its content in full, rather than measuring indefinitely.

#### Scenario: A short resume is one sheet

- **WHEN** a resume's content fits within a single page
- **THEN** one sheet is shown

#### Scenario: A long resume is several sheets

- **WHEN** a resume's content exceeds one page
- **THEN** additional sheets are shown, each separated by a gap

#### Scenario: An entry is not split across the gap

- **WHEN** a block would cross a page boundary
- **THEN** it begins on the following sheet instead

#### Scenario: Enlarging the document repaginates it

- **WHEN** the size scale is increased enough to overflow the current last page
- **THEN** a further sheet appears

#### Scenario: Pagination changes nothing that is stored

- **WHEN** the document repaginates
- **THEN** no stored value changes and the document reports no unsaved change

#### Scenario: The content survives unmeasured pagination

- **WHEN** pagination has not been measured
- **THEN** every section of the document is still rendered

#### Scenario: An edit that changes no height does not re-measure the document

- **WHEN** a candidate edits text without changing the document's height
- **THEN** the document's blocks are not re-measured, and the pagination already applied stands

#### Scenario: A burst of edits measures once

- **WHEN** several changes to the document arrive within one frame
- **THEN** the document is measured once for all of them

#### Scenario: The first paint is paginated

- **WHEN** a document is opened, or its template or style changes
- **THEN** the pagination for that document is applied before it is painted

## ADDED Requirements

### Requirement: Page geometry has one definition

The page size, the document's page margin, and the gap drawn between sheets SHALL be defined in
**exactly one place**, and every consumer SHALL read that definition: the sheets drawn on screen,
the measurement that decides where a page ends, and the stylesheet that prints the document.

The definition SHALL be expressed in a form the print path can read directly, so that producing the
document as a printed or exported artifact requires no second statement of the same geometry.

Changing the geometry in that one place SHALL change the screen, the measurement, and the printed
page together.

#### Scenario: Screen and print agree on where a page ends

- **WHEN** a document is paginated on screen and then printed
- **THEN** each printed page begins with the block that begins the corresponding sheet on screen

#### Scenario: The geometry is not restated

- **WHEN** the rendering code and stylesheets are inspected
- **THEN** the page height, the page margin, and the sheet gap each appear as one definition, read
  by the sheets, the measurement, and the print rules

#### Scenario: Changing the geometry moves screen and paper together

- **WHEN** the page margin is changed in its definition
- **THEN** the on-screen sheets, the measured page boundaries, and the printed page all reflect it

### Requirement: A document can be rendered read-only without an editing surface

A resume rendered for reading SHALL use the same template components and the same stylesheets as
the editable document, so that the two cannot drift apart.

A read-only rendering SHALL NOT create an editing surface: it SHALL hold no editing state, offer no
selection, and present no input control. Its cost SHALL be that of rendering the document.

#### Scenario: A saved resume renders through the same template

- **WHEN** a saved resume is displayed read-only
- **THEN** it is drawn by the same template components and stylesheets as the editable document,
  with its overlay and style applied

#### Scenario: A read-only document has no editing state

- **WHEN** a saved resume is displayed read-only
- **THEN** no field is selectable, no input control is present, and no editing state is created
