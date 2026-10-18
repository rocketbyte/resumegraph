# template-rendering Specification

## Purpose

TBD - created by archiving change executive-template. Update Purpose after archive.

## Requirements

### Requirement: The catalog offers more than one template, each with its own guarantees

The catalog SHALL contain more than one template, and each SHALL state **its own** ATS guarantees
rather than inheriting another's.

A guarantee SHALL describe what that template's renderer actually does. A template whose layout is
not single-column SHALL NOT claim to be.

#### Scenario: Each template states guarantees true of itself

- **WHEN** the catalog is read
- **THEN** every template carries its own non-empty list of ATS guarantees

#### Scenario: A multi-column template does not claim a single column

- **WHEN** a template renders any part of its content in visual columns
- **THEN** its guarantees do not claim a single column, and instead state how a parser reads it

### Requirement: The Executive template reproduces its reference

The catalog SHALL include an `executive` template rendering a US-Letter document with:

- a coloured header band carrying a monogram derived from the candidate's name, the name in large
  capitals, and the contact details beneath it;
- body sections under small-capital headings separated by hairline rules;
- a **two-column** skills list;
- experience entries showing title and employer on one line with the date range aligned right,
  followed by bullets;
- education, languages, personal information, locations, and websites/profiles sections.

Every section SHALL be omitted rather than rendered empty when the résumé holds no data for it.

The monogram SHALL be derived from the name and SHALL NOT be separately editable, so it cannot
disagree with the name above it.

#### Scenario: The document renders the reference's sections

- **WHEN** a résumé populating every section is rendered
- **THEN** the header, summary, skills, experience, education, languages, personal information,
  locations and websites sections all appear

#### Scenario: An absent section is omitted

- **WHEN** a résumé has no links
- **THEN** no websites section and no empty heading is rendered

#### Scenario: The monogram follows the name

- **WHEN** the candidate's name is edited
- **THEN** the monogram reflects the new name and was never separately editable

#### Scenario: Skills read linearly despite two columns

- **WHEN** the skills section is rendered
- **THEN** its items are one list in document order, so extracted text reads them in sequence

#### Scenario: The coloured header prints its colour

- **WHEN** the document is printed
- **THEN** the header band's colour is forced rather than left to the browser's background setting

### Requirement: A presentation applies to any template

An overlay stored while one template was selected SHALL apply unchanged when another is selected,
because it addresses résumé fields rather than template structure.

#### Scenario: Edits survive a switch between two real templates

- **WHEN** a candidate edits a field under one template and selects another
- **THEN** the edit is present and applied in the newly selected template

### Requirement: The template catalog is framework-free data

`libs/core` SHALL define the set of available resume templates as **data**: each entry carries a
stable identifier, a display name, a one-line description, the page size it is designed for, **the
number of columns its body is laid out in**, and the ATS properties it guarantees. The catalog SHALL
depend on nothing but `zod` — no React, no editor library, no rendering code — so that the same
catalog is readable by the API, the web app, and any future render service.

The column count SHALL be **structured data**, not derived by reading the guarantee text. A
guarantee is a sentence written for a candidate; a value read out of one would become wrong the
first time it was reworded, in a claim a screening system depends on.

The column count SHALL agree with what that template's renderer actually does, and with what its
guarantees say in words.

A template identifier SHALL be validated by a schema derived from the catalog, so that an
identifier absent from the catalog cannot be stored or requested.

The catalog SHALL name exactly one **default** template, used when a resume has never had one
chosen for it.

#### Scenario: Every catalog entry is complete

- **WHEN** the catalog is read
- **THEN** every entry has a non-empty name, a non-empty description, a page size, a column count,
  and at least one stated ATS property

#### Scenario: The column count agrees with the guarantees

- **WHEN** a template states two columns in its guarantees
- **THEN** its structured column count is two, and the reverse holds for a single-column template

#### Scenario: An unknown template identifier is refused

- **WHEN** an identifier that is not in the catalog is validated
- **THEN** validation fails

#### Scenario: The default template exists in the catalog

- **WHEN** the default template identifier is read
- **THEN** it resolves to a catalog entry

#### Scenario: The catalog imports no framework

- **WHEN** the template module's imports are inspected
- **THEN** they are limited to `zod` and other framework-free modules of `libs/core`

### Requirement: A template renders the structured resume without re-parsing it

A template SHALL be a renderer over the `ResumeObject` alone. It SHALL NOT parse free text, SHALL
NOT request additional data, and SHALL NOT make a model call, so that presenting the same resume
in a different template costs no LLM tokens and no re-analysis.

A template SHALL render every section the resume object populates and SHALL omit — rather than
render empty — a section for which the resume holds no data.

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

### Requirement: The Harvard template reproduces its reference layout

The catalog SHALL include a `harvard` template that renders a US-Letter document with:

- a centred header block — the candidate's name, then the headline, then a single contact line
  whose present details are joined by a consistent separator;
- section headings in small capitals above a full-width horizontal rule;
- experience entries laid out in two columns, with employer and job title on the left and
  location and the date range right-aligned on the matching lines;
- bullets with a hanging indent, so a wrapped line aligns with the text above it rather than with
  the bullet marker;
- a skills block rendering each group as an inline `Category: item, item` line rather than as a
  grid, a chart, or a rating bar.

The template's typography, spacing, rules and page geometry SHALL be defined in one place, and no
rendered node SHALL be able to override them.

#### Scenario: The document is a single column with no tables or graphics

- **WHEN** the Harvard template renders any resume
- **THEN** the document contains no table, no multi-column text flow, no image, and no icon font
  carrying meaning — satisfying the knowledge base's format/ATS rules

#### Scenario: Bullets hang rather than wrap under the marker

- **WHEN** a bullet's text is long enough to wrap
- **THEN** the wrapped line aligns with the first line's text, not with the bullet marker

#### Scenario: A skill group renders inline

- **WHEN** a resume has a skill group with several items
- **THEN** it renders as one line naming the category followed by its items, with no rating
  indicator and no per-item years

### Requirement: The rendered document is paper, not a themed surface

A rendered resume SHALL use document colours — a light page with dark text — in **both** the
light and dark application themes. It SHALL NOT derive its page background, text colour, or rule
colour from the application's theme tokens, because the artifact is printed and read outside the
application.

The application chrome surrounding the document SHALL continue to follow the active theme.

#### Scenario: The document stays light in dark mode

- **WHEN** the application is in dark theme
- **THEN** the rendered resume page keeps its light background and dark text, while the
  surrounding interface is dark

### Requirement: The template is printable at real page geometry

A template SHALL declare print rules that produce a correctly proportioned document from the
browser's own print path: the page size the catalog states for it, the document's own margins, and
page breaks that do not split an experience entry between its heading and its first bullet.

Printing SHALL exclude every editing affordance — controls, selection outlines, hover states, and
any interface chrome — so that the printed page contains the document and nothing else.

The printed document SHALL carry real, selectable text rather than an image.

#### Scenario: Editing affordances do not print

- **WHEN** the document is printed while a section is selected
- **THEN** no control, outline, or input chrome appears on the printed page

#### Scenario: An experience entry is not orphaned across a page break

- **WHEN** an experience entry would fall across a page boundary
- **THEN** the entry's heading is not left alone at the foot of a page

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

### Requirement: Which templates are offered is operator-configurable

The catalog SHALL remain the definitive set of templates that **exist**, and SHALL keep the
renderer-bound facts — identifier, page size, and ATS guarantees — in the framework-free layer,
so that what a template claims stays verifiable against what its renderer does.

Separately, the system SHALL support per-template **operator configuration**: whether a template is
offered, the order it is offered in, whether it is emphasised, and an optional short badge. This
configuration SHALL be data an operator can change without a deployment.

Resolving the offered templates SHALL be a **pure function** over the catalog and the
configuration. Configuration naming a template the catalog does not contain SHALL be ignored, so
configuration can never introduce a template that has no renderer.

Resolution SHALL yield **at least one** template. If configuration would leave none offered, or no
configuration is available at all, the catalog's default SHALL be offered — an editor with nothing
to choose is a broken screen, and a misconfiguration must not produce one.

Absent configuration SHALL behave exactly as the catalog alone: every template offered, in catalog
order, none emphasised.

#### Scenario: Configuration decides what is offered and in what order

- **WHEN** configuration disables one template and orders the rest
- **THEN** the disabled one is not offered and the others appear in the configured order

#### Scenario: No configuration is the catalog

- **WHEN** no configuration exists
- **THEN** every catalog template is offered, in catalog order

#### Scenario: Configuration cannot invent a template

- **WHEN** configuration names an identifier the catalog does not contain
- **THEN** it is ignored and no such template is offered

#### Scenario: Something is always offered

- **WHEN** configuration would leave no template enabled
- **THEN** the catalog's default template is offered anyway

#### Scenario: Unreachable configuration degrades to the catalog

- **WHEN** the configuration store cannot be read
- **THEN** the offered templates are the catalog's, and the editor still opens

#### Scenario: The guarantees stay in code

- **WHEN** a template's ATS guarantees or page size are read
- **THEN** they come from the catalog and cannot be overridden by configuration

### Requirement: The offered templates are served to the client

The API SHALL expose the resolved templates so the editor renders the same list the operator
configured.

The response SHALL carry no personal data and SHALL be identical for every caller, since it
describes the product rather than any account.

#### Scenario: The editor is served the resolved list

- **WHEN** the templates are requested
- **THEN** the response carries each offered template's identifier, name, description, page size,
  column count, ATS guarantees, and its emphasis and badge when configured

#### Scenario: The response is not owner-scoped

- **WHEN** two different accounts request the templates
- **THEN** both receive the same list, and it contains no resume text, identifier, or account data

### Requirement: Disabling a template does not restyle documents already using it

A stored presentation naming a template that configuration no longer offers SHALL continue to
render in that template.

Disabling SHALL affect only what is offered for selection.

#### Scenario: A saved resume keeps its template

- **WHEN** an owner opens a resume whose stored template has since been disabled
- **THEN** it renders in that template, unchanged

#### Scenario: A disabled template is not offered for new selection

- **WHEN** the chooser is shown
- **THEN** the disabled template is absent from it

### Requirement: Every template supplies its own miniature

Each template in the catalog SHALL supply a **miniature** of its own layout, alongside the renderer
that draws its document, so that what the chooser shows for a template is decided by that template
rather than by the chooser.

The miniature SHALL depict the template's distinguishing structure — its header treatment and its
column count — rather than the content of any particular résumé. It SHALL contain no résumé text
and no account data.

Every template the catalog offers SHALL have a miniature. A template with no miniature SHALL NOT be
possible to add.

Miniatures SHALL be presentational only: they SHALL carry no accessible name of their own, and a
card's accessible name SHALL remain its template's name.

#### Scenario: The catalog and the miniatures name the same templates

- **WHEN** the catalog's templates and the available miniatures are compared
- **THEN** they name exactly the same templates

#### Scenario: A miniature depicts its own template

- **WHEN** two templates differ in header treatment or column count
- **THEN** their miniatures differ correspondingly

#### Scenario: A miniature carries no personal data

- **WHEN** a miniature is rendered
- **THEN** it draws only the template's structure, and no text from any résumé

#### Scenario: The miniature adds nothing for assistive technology

- **WHEN** a template's card is read by a screen reader
- **THEN** it is announced by its template's name, and the miniature contributes no separate label
