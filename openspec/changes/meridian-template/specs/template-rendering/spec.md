## MODIFIED Requirements

### Requirement: The document is presented as discrete pages

A rendered resume SHALL be shown as **separate sheets at the template's stated page size**, with a
visible gap between them, rather than as one continuous column. Each sheet SHALL be identifiable by
its position in the document.

Content that would cross a page boundary SHALL be moved whole onto the following sheet rather than
split across the gap, applying the same rule the template's print stylesheet applies — so that
where a page ends on screen is where it ends on paper.

A template MAY declare **independent flows** — regions whose content is laid out side by side
rather than one after another. Pagination SHALL be measured **per flow**: a flow's content SHALL be
broken by its own height, and SHALL NOT be displaced by content that belongs to another flow. The
number of sheets SHALL be the deepest sheet any flow reaches. A template that declares no flow
SHALL be paginated as a single flow, unchanged.

A template MAY declare that a region's **list items**, rather than the region itself, are what moves
onto the following sheet. A region so declared SHALL break between its items. A region not so
declared SHALL move whole, so that an entry is never separated from its own bullets.

A heading SHALL be held with what follows it ONLY when what follows could fit on a sheet by itself.
A heading SHALL NOT be moved on account of content that overflows a sheet wherever it begins.

Nothing SHALL be drawn in the gap between two sheets, because that gap belongs to no page. This
SHALL NOT apply on paper, where there is no gap.

The number of sheets SHALL follow the content: it SHALL grow when the document grows, when the
size scale increases, and shrink when either reduces.

Pagination SHALL be derived from the content. The candidate SHALL NOT be able to insert, move, or
delete a page break.

Pagination SHALL NOT alter the document's content, its order, or any stored value — it SHALL be
presentation only, and a resume whose pagination has not been measured SHALL still render its
content in full.

#### Scenario: A short resume is one sheet

- **WHEN** a resume's content fits within a single page
- **THEN** one sheet is shown

#### Scenario: A long resume is several sheets

- **WHEN** a resume's content exceeds one page
- **THEN** additional sheets are shown, each separated by a gap

#### Scenario: An entry is not split across the gap

- **WHEN** a block would cross a page boundary
- **THEN** it begins on the following sheet instead

#### Scenario: A column is broken by its own content

- **WHEN** a template lays two flows side by side and one of them overflows a page
- **THEN** only that flow's content is moved onto the following sheet, and the other flow keeps
  its own position

#### Scenario: A long list breaks between its items

- **WHEN** a region declared as breakable holds more items than fit on one sheet
- **THEN** the items that do not fit begin on the following sheet, and none is drawn in the gap

#### Scenario: A heading is not moved for a block that fits nowhere

- **WHEN** a heading is followed by a block taller than a whole sheet
- **THEN** the heading stays where it is, rather than being moved to a sheet the block will
  overflow anyway

#### Scenario: The gap between sheets stays empty

- **WHEN** any part of the document would paint across the gap between two sheets
- **THEN** nothing is visible there on screen, and the printed document is unaffected

#### Scenario: A single-flow document is unaffected

- **WHEN** a template declares no independent flow
- **THEN** its pages break exactly where they broke before flows existed

#### Scenario: Enlarging the document repaginates it

- **WHEN** the size scale is increased enough to overflow the current last page
- **THEN** a further sheet appears

#### Scenario: Pagination changes nothing that is stored

- **WHEN** the document repaginates
- **THEN** no stored value changes and the document reports no unsaved change

#### Scenario: The content survives unmeasured pagination

- **WHEN** pagination has not been measured
- **THEN** every section of the document is still rendered

## ADDED Requirements

### Requirement: The Meridian template reproduces its reference

The catalog SHALL include a `meridian` template rendering a US-Letter document with:

- a full-bleed **crown band** carrying a monogram derived from the candidate's name, flanked by a
  rule on each side, above the name set in serif small capitals;
- a full-bleed **contact rule** in the template's accent colour, holding the contact details the
  résumé has, separated by drawn bullets;
- a body of **two columns** divided by a full-height hairline: a main column carrying the summary,
  experience, education, certifications, languages, personal information and locations; and a
  sidebar carrying the technical skills and the websites/profiles;
- a **marker on the hairline beside each sidebar heading**, centred on that heading.

Every section SHALL be omitted rather than rendered empty when the résumé holds no data for it.

The monogram SHALL be derived from the name and SHALL NOT be separately editable, so it cannot
disagree with the name below it.

The skills group naming the candidate's languages SHALL be rendered once, in the languages section,
and SHALL NOT also appear in the sidebar's technical skills.

#### Scenario: The document renders the reference's sections

- **WHEN** a résumé populating every section is rendered
- **THEN** the crown band, contact rule, summary, experience, education, languages, personal
  information, locations, technical skills and websites sections all appear

#### Scenario: An absent section is omitted

- **WHEN** a résumé has no links
- **THEN** no websites section and no empty heading is rendered

#### Scenario: The monogram follows the name

- **WHEN** the candidate's name is edited
- **THEN** the monogram reflects the new name and was never separately editable

#### Scenario: A sidebar heading is marked on the divider

- **WHEN** the sidebar renders a section heading
- **THEN** a marker is drawn on the dividing hairline beside it

#### Scenario: The bands print their colour

- **WHEN** the document is printed
- **THEN** the crown band's and the contact rule's colours are forced rather than left to the
  browser's background setting

### Requirement: A structural two-column template discloses its reading order

A template laid out as **structural columns** SHALL state in its guarantees that it is two columns
and SHALL state the order in which its text is read. Structural columns are separate regions of
content set side by side, rather than one list reflowed into visual tracks.

Such a template SHALL write its main column **before** its sidebar in the document, so that reading
in document order yields the résumé in full and then the sidebar.

Its guarantees SHALL NOT reuse the phrasing of a template whose columns are visual, because the
property that makes those safe does not hold here.

#### Scenario: The catalog states the arrangement

- **WHEN** a structurally two-column template's guarantees are read
- **THEN** they say the layout is two columns and say which column is read first

#### Scenario: The main column precedes the sidebar

- **WHEN** the document is rendered
- **THEN** every main-column section appears before the first sidebar section in document order

#### Scenario: It does not borrow a visual-column claim

- **WHEN** a structurally two-column template's guarantees are read
- **THEN** they do not claim that the extracted text is linear
