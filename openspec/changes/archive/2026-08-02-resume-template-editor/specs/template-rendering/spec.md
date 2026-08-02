## ADDED Requirements

### Requirement: The template catalog is framework-free data

`libs/core` SHALL define the set of available resume templates as **data**: each entry carries a
stable identifier, a display name, a one-line description, the page size it is designed for, and
the ATS properties it guarantees. The catalog SHALL depend on nothing but `zod` — no React, no
editor library, no rendering code — so that the same catalog is readable by the API, the web app,
and any future render service.

A template identifier SHALL be validated by a schema derived from the catalog, so that an
identifier absent from the catalog cannot be stored or requested.

The catalog SHALL name exactly one **default** template, used when a resume has never had one
chosen for it.

#### Scenario: Every catalog entry is complete

- **WHEN** the catalog is read
- **THEN** every entry has a non-empty name, a non-empty description, a page size, and at least
  one stated ATS property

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
