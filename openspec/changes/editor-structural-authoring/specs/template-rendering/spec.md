## MODIFIED Requirements

### Requirement: A template renders the structured resume without re-parsing it

A template SHALL be a renderer over the `ResumeObject` alone. It SHALL NOT parse free text, SHALL
NOT request additional data, and SHALL NOT make a model call, so that presenting the same resume
in a different template costs no LLM tokens and no re-analysis.

A template SHALL render every section the resume object populates and SHALL omit — rather than
render empty — a section for which the resume holds no data.

A template SHALL render the résumé's **custom sections** using the same section machinery it uses
for the sections it knows, placing them after those sections in the order the résumé declares them.
A custom section carries a heading and entries; it SHALL NOT carry a layout, so that a candidate
cannot produce a document a template is unable to draw.

#### Scenario: Switching template costs nothing but a re-render

- **WHEN** a resume is presented in one template and then in another
- **THEN** no model call is made and the underlying resume object is unchanged

#### Scenario: An absent section is omitted, not left empty

- **WHEN** a resume object has no education entries
- **THEN** the rendered document contains no education heading and no empty education block

#### Scenario: Optional contact details do not render as placeholders

- **WHEN** a resume object has no email
- **THEN** the contact line renders the details that exist, with no placeholder text and no
  stray separator

#### Scenario: Every template draws a custom section

- **WHEN** a résumé carrying a custom section is rendered in each offered template
- **THEN** each rendering shows that heading and its entries, styled as that template styles its
  own sections

#### Scenario: A résumé with no custom sections is unchanged

- **WHEN** a résumé declaring no custom sections is rendered
- **THEN** the document is identical to the one rendered before custom sections existed

## ADDED Requirements

### Requirement: A linked field renders as a followable anchor

A field carrying a validated link target SHALL render as an anchor with that target, in the on-screen
document and in the print rendering alike.

The print rendering is the export path: the product's PDF is produced by printing the document, so
an anchor present when the page is printed is what makes the exported file's link followable. A
link that exists only on screen SHALL be treated as a defect, not a limitation.

Rendered anchors SHALL disclaim their opener, because the exported document is opened in contexts
this product does not control.

An anchor SHALL NOT alter the field's box. A linked field occupies the same space, at the same
size, as the same field unlinked, so that adding a link cannot reflow the page.

#### Scenario: The anchor is present in the printed document

- **WHEN** a document containing a linked field is rendered for print
- **THEN** the print output contains an anchor carrying that target

#### Scenario: Linking does not reflow the page

- **WHEN** a link is added to a field
- **THEN** the position and height of every other element in the document are unchanged
