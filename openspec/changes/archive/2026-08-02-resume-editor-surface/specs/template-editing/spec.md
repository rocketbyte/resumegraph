## ADDED Requirements

### Requirement: The editing surface is the Editor

The surface where a candidate edits a resume SHALL be named the **Editor**, in its heading, in the
controls that lead to it, and in its address.

The address it previously occupied SHALL continue to resolve, redirecting to the new one, so that a
link already shared or bookmarked does not break.

#### Scenario: The editor is named consistently

- **WHEN** the editing surface is open
- **THEN** its heading and its address both identify it as the editor

#### Scenario: The previous address still resolves

- **WHEN** the previous address is opened
- **THEN** the editor opens at its new address

### Requirement: The editor shows the document before its chrome

The editor SHALL present the document as the first substantial thing on the screen. It SHALL NOT
stack a page title, a duplicated navigation link, a separate save bar and an instructional line
above the document when the surrounding shell already provides the way back.

Guidance about how to edit SHALL be present but subordinate to the document and its controls.

#### Scenario: The document is not buried under chrome

- **WHEN** the editor opens
- **THEN** there is at most one band of controls above the document, and no duplicated
  back-navigation

### Requirement: Saving and exporting sit together at the end of the action bar

The editor SHALL present **one** action bar carrying the formatting controls, and SHALL place
**save** and **export** together at its end.

Both actions SHALL be presented as **icon controls**, so that a row of controls is not broken by a
row of prose. Their purpose SHALL remain available as an accessible name and a tooltip.

Save state SHALL be carried by the **save control itself** — whether it is actionable, its tone, and
its accessible name — rather than by a separate status line, and SHALL still distinguish unsaved
changes, saving, saved, and failure. The state SHALL also be announced to assistive technology, so
that it is never a purely visual signal.

#### Scenario: One bar carries formatting and actions

- **WHEN** the editor is open
- **THEN** the formatting controls, the save action and the export action are in the same bar, with
  save and export at its end

#### Scenario: The actions are icons, not prose

- **WHEN** the action bar is rendered
- **THEN** save and export are icon controls carrying no visible text label, and each has an
  accessible name describing what it does

#### Scenario: Save state remains legible

- **WHEN** the document has unsaved changes, is saving, has saved, or has failed to save
- **THEN** the save control distinguishes those cases through whether it is actionable, its tone and
  its accessible name

#### Scenario: Save state is not a purely visual signal

- **WHEN** the save state changes
- **THEN** the new state is announced to assistive technology

### Requirement: Export offers the formats the product can produce, and names the one it cannot

The export control SHALL offer the formats the product actually produces: a **page-accurate PDF**
and the **ATS-safe plain text**.

A format the product does not yet produce SHALL be listed and shown as unavailable rather than
omitted, so that a candidate who needs it learns so immediately instead of searching for it.

Export SHALL remain gated by the export entitlement; choosing a template and editing SHALL remain
ungated.

#### Scenario: The offered formats are the ones that work

- **WHEN** the export control is opened
- **THEN** it offers a PDF and a plain-text export, and both produce the document

#### Scenario: An unavailable format says so

- **WHEN** the export control is opened
- **THEN** a format the product cannot yet produce is listed and marked unavailable, and cannot be
  chosen

#### Scenario: Export stays entitled, editing stays free

- **WHEN** an account without the export entitlement opens the editor
- **THEN** it can choose a template and edit, and the export control tells it what unlocks export

### Requirement: The rail chooses a template, then explains it, then reassures

The editor SHALL present the templates as a **chooser** — one card per offered template, showing
its name and page size, with the selected one unmistakably marked and an emphasised template
distinguishable.

Beneath the chooser the editor SHALL describe the **selected** template, and the ATS guarantees
SHALL be presented **last**, below the description.

The chooser SHALL render the offered templates from the served list, in the order given, and SHALL
remain a list when only one template is offered.

The default template SHALL be selected for a resume that has never had one stored.

#### Scenario: The chooser shows what is offered, in order

- **WHEN** the editor opens
- **THEN** the chooser shows one card per offered template, in the served order

#### Scenario: The selected template is unmistakable

- **WHEN** a template is selected
- **THEN** its card is marked as selected and the description below the chooser is that template's

#### Scenario: Reassurance comes last

- **WHEN** the rail is read from top to bottom
- **THEN** the chooser comes first, the selected template's description next, and the ATS
  guarantees last

#### Scenario: A new resume starts on the default template

- **WHEN** a resume that has never been edited is opened in the editor
- **THEN** the catalog's default template is selected
