## ADDED Requirements

### Requirement: The product supplies the typefaces it offers

Every typeface the document catalog offers SHALL be **supplied by the product** as a bundled font
file, rather than resolved from whatever the reader's machine happens to have installed.

The same font files SHALL be used wherever the document is drawn — in the application and in any
service that renders it — so that a resume's appearance is a property of the resume and not of the
machine displaying it.

Where a font metrically compatible with the named typeface exists, the supplied file SHALL be
metrically compatible, so that a document keeps the line breaks the named typeface produces.

A supplied font that fails to load SHALL fall back to the catalog's existing font stack; the
document SHALL always render in a typeface of the family it names.

#### Scenario: Every catalog typeface is supplied

- **WHEN** the document font catalog is inspected
- **THEN** each entry names a font file the product serves

#### Scenario: The same resume renders the same on any machine

- **WHEN** the same resume is rendered on two machines with different installed fonts
- **THEN** both draw it in the supplied typeface

#### Scenario: A missing font degrades to the stack

- **WHEN** a supplied font file cannot be loaded
- **THEN** the document renders in the catalog's declared fallback stack rather than failing

### Requirement: Templates render outside the application

A template SHALL be renderable **without the web application**: its components, its stylesheets,
its page geometry and its pagination SHALL live in a shared location that a server-side renderer
can depend on directly.

That shared location SHALL remain free of application concerns — no API client, no authentication,
no storage, and no server SDK — so that the same definition can be used on both sides without
carrying either side's dependencies.

Rendering a template SHALL require only the structured resume, its presentation, and the template
identifier.

#### Scenario: A template renders with no application present

- **WHEN** a template is rendered from the shared location with a resume and a presentation
- **THEN** it produces the document without the web application

#### Scenario: The shared location carries no application dependency

- **WHEN** the shared template location's dependencies are inspected
- **THEN** it imports no API client, no authentication, no storage client, and no server SDK
