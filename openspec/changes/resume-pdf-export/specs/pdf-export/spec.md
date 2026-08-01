## ADDED Requirements

### Requirement: A render is a pure function of what is stored

Rendering a résumé SHALL depend on **nothing but the stored document**: the structured résumé, its
stored presentation — the template identifier, the overlay of edits, the document style, and the
per-field formatting — and the renderer's own version.

A render SHALL NOT depend on anything ambient: not on the fonts installed where it runs, not on a
viewport size, not on a device pixel ratio, not on a browser's default stylesheet, not on a locale
or a time zone, and not on any state held only by the editing session.

Given the same stored document and the same renderer version, every render SHALL produce the same
document, wherever and whenever it runs. The stored document SHALL therefore be sufficient on its
own to reproduce what the candidate saw, with no editing session present and no client involved.

The stored presentation SHALL remain a description of the **document**, not of the editor: no
serialized component tree, node identifier, measured layout, or rendered snapshot SHALL be stored
in order to make a backend render possible.

#### Scenario: The backend renders from storage alone

- **WHEN** a résumé is rendered on the server from its stored résumé and presentation, with no
  editing session and no client involved
- **THEN** the rendered document is the one the candidate saw in the editor

#### Scenario: The same stored document renders identically twice

- **WHEN** the same stored document is rendered twice at the same renderer version, on different
  machines
- **THEN** both renders are identical

#### Scenario: The host's installed fonts do not affect the result

- **WHEN** the same stored document is rendered on a host with different fonts installed
- **THEN** the rendered document is unchanged, because the typeface comes from the stored style and
  the supplied font files

#### Scenario: Storage holds a document, not an editor state

- **WHEN** a stored presentation is inspected
- **THEN** it holds a template identifier, résumé field paths and their values, a document style
  and per-field formatting — and no component tree, node identifier, or measured layout

### Requirement: The exported PDF is the rendered document

The exported PDF SHALL be produced from the **same template components, the same stylesheets, the
same page geometry and the same pagination** as the document rendered on screen. There SHALL NOT be
a second authoring of any template for export purposes.

A template SHALL be defined once, in a location both the application and the renderer depend on. A
change to a template SHALL take effect in the rendered document and in the exported file together,
without a second edit.

The exported document SHALL begin each page with the same block that begins the corresponding
sheet on screen.

#### Scenario: One definition of each template

- **WHEN** the codebase is inspected for a template's layout
- **THEN** exactly one implementation of that template exists, and both the on-screen document and
  the export render through it

#### Scenario: A template change reaches the export without a second edit

- **WHEN** a template's layout is changed
- **THEN** the exported PDF reflects the change with no separate export-side change

#### Scenario: Page boundaries agree

- **WHEN** a résumé that spans more than one page is exported
- **THEN** each page of the PDF begins with the block that begins the corresponding sheet in the
  editor

#### Scenario: The candidate's formatting is honoured

- **WHEN** a résumé with an overlay, a document style and per-field formatting is exported
- **THEN** the PDF shows the edited text, the chosen typeface, size scale and ink, and the
  per-field emphasis, alignment and ink — as the editor shows them

### Requirement: The exported PDF carries real text

The exported PDF SHALL contain a **text layer**: its text SHALL be selectable, searchable, and
extractable in reading order by a machine. The document SHALL NOT be exported as an image.

Extraction SHALL yield the document's text in the order it is read, including for a template that
draws part of the document in columns.

#### Scenario: The text can be extracted

- **WHEN** text is extracted from an exported PDF
- **THEN** the résumé's name, section headings, entries and bullets are present as text

#### Scenario: A multi-column template extracts linearly

- **WHEN** text is extracted from a PDF of a template that draws a list in columns
- **THEN** the extracted text reads in document order

### Requirement: The document is rendered by a private, stateless service

Rendering SHALL be performed by a service that is **not publicly reachable**. It SHALL accept only
authenticated calls from the application's own backend identity, and SHALL reject an unauthenticated
call.

The renderer SHALL be **stateless**: it SHALL retain no résumé content after it has responded, and
SHALL persist nothing of its own.

The renderer SHALL be given the document to render directly. It SHALL NOT be pointed at an
application URL, SHALL NOT hold or receive an end-user credential, and SHALL NOT perform an
authenticated request on a candidate's behalf.

The renderer SHALL NOT write résumé text, or any other personal data, to a log, an error report, or
a trace attribute.

#### Scenario: An unauthenticated call is refused

- **WHEN** the render service is called without the backend's service identity
- **THEN** the call is refused and nothing is rendered

#### Scenario: Nothing is retained

- **WHEN** the render service has returned a rendered document
- **THEN** it holds no résumé content and has persisted nothing

#### Scenario: The renderer holds no session

- **WHEN** the render service renders a document
- **THEN** it received the document's content directly, and used no end-user credential

#### Scenario: Personal data does not reach diagnostics

- **WHEN** a render succeeds or fails
- **THEN** no résumé text, answer, or other personal data appears in a log line, an error report,
  or a trace attribute

### Requirement: Export is owner-scoped, entitled, and unmetered

Exporting a résumé SHALL be available only to the account that owns it; a request from any other
account SHALL be refused.

Export SHALL require the `template_export` entitlement, the same grant that gates the export
control. Choosing a template and editing SHALL remain ungated.

Export SHALL NOT consume a run allowance or a credit, and SHALL NOT make a model call.

#### Scenario: A non-owner cannot export

- **WHEN** an account requests an export of a résumé it does not own
- **THEN** the request is refused

#### Scenario: An unentitled account cannot export

- **WHEN** an account without the export entitlement requests an export
- **THEN** the request is refused, and the account is told what grants it

#### Scenario: Exporting costs no allowance

- **WHEN** an entitled owner exports a résumé
- **THEN** no run allowance or credit is consumed and no model call is made

### Requirement: An unchanged résumé is not re-rendered

A rendered artifact SHALL be identified by the inputs that determine its bytes: the résumé, the
overlay, the template, the document style, the per-field formatting, and the renderer's own version.

Exporting a résumé whose inputs are unchanged SHALL return the artifact already rendered, without
rendering again. Changing any of those inputs SHALL produce a new artifact.

A change to the renderer — a template, a font, or the rendering engine — SHALL invalidate every
previously rendered artifact through the renderer version, so that no stale artifact can be served
for a document that would now render differently.

#### Scenario: A re-download does not re-render

- **WHEN** an owner exports the same unchanged résumé twice
- **THEN** the second export returns the already-rendered artifact and starts no new render

#### Scenario: An edit produces a new artifact

- **WHEN** an owner edits one character and exports again
- **THEN** a new artifact is rendered and returned

#### Scenario: A renderer change invalidates the cache

- **WHEN** the renderer version changes
- **THEN** a subsequent export renders again rather than returning the previous artifact

### Requirement: Rendered artifacts are private and expire

A rendered artifact SHALL be stored privately. It SHALL NOT be readable without authorization, and
SHALL NOT be served from a public URL.

An artifact SHALL be delivered to its owner through a **short-lived** authorization that expires.

A rendered artifact is derived personal data. It SHALL carry a retention limit after which it is
removed, and SHALL be deleted when the résumé it was rendered from is deleted.

#### Scenario: An artifact is not publicly readable

- **WHEN** a rendered artifact's storage location is requested without authorization
- **THEN** access is refused

#### Scenario: A delivery link expires

- **WHEN** the authorization issued for a download is used after its lifetime
- **THEN** it is refused

#### Scenario: Deleting the résumé deletes its renders

- **WHEN** a résumé is deleted
- **THEN** every artifact rendered from it is deleted

### Requirement: A failed export fails visibly and changes nothing

If a render cannot be produced, the export SHALL report the failure to the candidate rather than
returning an empty, partial, or placeholder file.

A failed export SHALL leave the résumé, its overlay and its presentation unchanged, and SHALL leave
no partial artifact stored.

#### Scenario: A failed render is reported

- **WHEN** rendering fails
- **THEN** the candidate is told the export did not succeed, and no file is downloaded

#### Scenario: A failed render stores nothing

- **WHEN** rendering fails
- **THEN** no partial artifact is stored and nothing about the résumé changes
