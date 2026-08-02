## ADDED Requirements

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

### Requirement: A template renders under the document's style

A template SHALL apply the document style — typeface, size scale, and ink — to the whole document
from a single place, so that the template's stylesheet remains the only definition of how it looks.

Applying a style SHALL NOT change the document's structure, its spacing rules, its margins, or its
page geometry.

The document SHALL continue to render in document colours in both application themes, and the
chosen ink SHALL be a document ink rather than a theme colour.

#### Scenario: A typeface applies to the whole document

- **WHEN** a typeface is chosen
- **THEN** every part of the document renders in it, and no part keeps the previous one

#### Scenario: Style does not alter geometry

- **WHEN** a style is applied
- **THEN** the page size and the document's margins are unchanged

#### Scenario: The document stays a document in dark theme

- **WHEN** the application is in dark theme
- **THEN** the sheets keep their light background and the chosen ink stays a document ink
