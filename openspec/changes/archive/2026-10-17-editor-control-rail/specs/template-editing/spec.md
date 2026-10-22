## MODIFIED Requirements

### Requirement: The formatting controls report what is selected

The designer SHALL present its formatting controls in the **rail beside the document**, organised
as labelled sections, rather than in a bar above it.

A control acting on the **whole document** and a control acting on the **selected line** SHALL NOT
be presented in the same group. Each SHALL sit under a heading naming the scope it applies to, so
that two controls drawn alike cannot be confused for one another.

The controls acting on a field SHALL be presented **when a field is selected**. With no field
selected, their section SHALL still be present and named, and SHALL carry — in place of the
controls — the instruction that reveals them, so that a candidate learns the controls exist before
knowing how to reach them.

The controls acting on a field SHALL reflect the selected field's current formatting so that the
candidate can see what is applied rather than having to infer it.

The controls acting on the selected field SHALL be **reachable without scrolling** the rail, so
that selecting a line never requires hunting for the controls that act on it.

Changing formatting SHALL mark the document unsaved by the same rule text edits do.

#### Scenario: Field controls are absent, and explained, with nothing selected

- **WHEN** no field is selected
- **THEN** the section for the selected line is present and named, carries no emphasis, ink or
  alignment control, and states how to reveal them

#### Scenario: Field controls appear with the selection

- **WHEN** a candidate selects a field
- **THEN** the emphasis, ink and alignment controls are presented, without scrolling the rail

#### Scenario: The controls show the selected field's state

- **WHEN** a candidate selects a field that is emphasised and centred
- **THEN** the emphasis and centre controls are shown as active

#### Scenario: Document and line controls are never in one group

- **WHEN** a candidate has a line selected and both the document's and the line's colour controls
  are shown
- **THEN** they are in different sections, each under a heading naming its scope, and not adjacent
  within one group

#### Scenario: Formatting is unsaved work like any other

- **WHEN** a candidate changes formatting
- **THEN** the document reports unsaved changes, and saving stores the formatting

### Requirement: Saving and exporting sit together at the end of the action bar

The editor SHALL present **one** action bar, and SHALL place **save** and **export** together at
its end. The bar SHALL NOT carry the formatting controls, which belong to the rail.

Both actions SHALL be presented as **icon controls**, so that a row of controls is not broken by a
row of prose. Their purpose SHALL remain available as an accessible name and a tooltip.

Save state SHALL be carried by the **save control itself** — whether it is actionable, its tone, and
its accessible name — rather than by a separate status line, and SHALL still distinguish unsaved
changes, saving, saved, and failure. The state SHALL also be announced to assistive technology, so
that it is never a purely visual signal.

#### Scenario: The bar carries the actions, not the formatting

- **WHEN** the editor is open
- **THEN** save and export are together at the end of the action bar, and no formatting control is
  in it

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

### Requirement: The rail chooses a template, then explains it, then reassures

The editor SHALL present the templates as a **chooser** — one card per offered template, showing
its name and a **miniature of that template's own layout**, with the selected one unmistakably
marked and an emphasised template distinguishable.

The chooser SHALL be **compact**: the cards SHALL be laid out several to a row rather than stacked
at document scale, so that the description and the guarantees below them remain reachable without
scrolling past the chooser.

Two templates SHALL NOT be depicted by the same miniature. A card's miniature SHALL depict the
template that card selects, so that templates are distinguishable without reading their names.

Beneath the chooser the editor SHALL describe the **selected** template, and SHALL state that
template's **page size** there. The page size SHALL NOT be repeated on every card.

The ATS guarantees SHALL be presented **last within the template section**, below the description,
as a **disclosure that is closed by default**. The disclosure SHALL be labelled with what it
contains, and opening it SHALL present the selected template's guarantees in full.

The chooser, the description and the guarantees SHALL form **one section of the rail**, in that
order. Sections that follow it SHALL NOT be interleaved with it.

The chooser SHALL render the offered templates from the served list, in the order given, and SHALL
remain a list when only one template is offered.

The default template SHALL be selected for a resume that has never had one stored.

#### Scenario: The chooser shows what is offered, in order

- **WHEN** the editor opens
- **THEN** the chooser shows one card per offered template, in the served order

#### Scenario: The selected template is unmistakable

- **WHEN** a template is selected
- **THEN** its card is marked as selected and the description below the chooser is that template's

#### Scenario: Each card depicts the template it selects

- **WHEN** two templates are offered
- **THEN** each card carries a miniature of its own template's layout, and the two miniatures differ

#### Scenario: The chooser does not crowd out what follows it

- **WHEN** the offered templates are shown
- **THEN** the cards are laid out several to a row, and the description and the guarantees follow
  the chooser on the same screen

#### Scenario: The page size is stated once, with the selected template

- **WHEN** the rail is read
- **THEN** the selected template's page size appears with its description, and no card repeats it

#### Scenario: Reassurance comes last in its section, and on demand

- **WHEN** the template section is read from top to bottom
- **THEN** the chooser comes first, the selected template's description next, and the ATS
  guarantees last, closed until they are asked for

#### Scenario: The template section is not interleaved

- **WHEN** the rail is read
- **THEN** the chooser, the description and the guarantees are contiguous, and no control from
  another section appears between them

#### Scenario: The guarantees are still readable in full

- **WHEN** the guarantees disclosure is opened
- **THEN** it lists every ATS guarantee the selected template states

#### Scenario: A new resume starts on the default template

- **WHEN** a resume that has never been edited is opened in the editor
- **THEN** the catalog's default template is selected

## ADDED Requirements

### Requirement: The rail is the document's control column

The editor SHALL present every control that governs the document's appearance in **one column
beside the document**, organised as **labelled sections** in a fixed order: the **template**, the
document's **typography**, and the **selected line**.

Every section SHALL be reachable without first choosing between them: no section SHALL be hidden
behind a tab, an accordion, or any other control that shows one section by hiding another. A
section MAY contain a disclosure of its own for content read once, such as the ATS guarantees.

The document's own settings SHALL be legible at rest — a candidate SHALL be able to see the
typeface, size and colour the document is currently set in without operating any control.

Guidance about how to edit SHALL be presented **inside the section it applies to**, rather than as
a separate instructional line above the document.

#### Scenario: The controls are one column, in sections

- **WHEN** the editor opens
- **THEN** the template, typography and selected-line controls are in one column beside the
  document, each under its own heading, in that order

#### Scenario: No section is hidden behind another

- **WHEN** the rail is read
- **THEN** every section's heading is present at once, and reading one section does not require
  hiding another

#### Scenario: The document's settings are visible without acting

- **WHEN** the editor opens
- **THEN** the typeface, size and colour the document is set in are all readable without opening
  any control

#### Scenario: Guidance sits with what it explains

- **WHEN** the editor opens with nothing selected
- **THEN** the instruction for formatting a line appears in the selected-line section, and no
  instructional line appears above the document
