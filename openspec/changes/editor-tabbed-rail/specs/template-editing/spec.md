## MODIFIED Requirements

### Requirement: The rail is the document's control column

The editor SHALL present every control that governs the document's appearance in **one column
beside the document**, organised as **tabs**: one carrying the **templates**, one carrying the
document's **design** — its typography and the controls for the selected line.

The active tab SHALL **follow the candidate's selection**:

- selecting an editable part of the document SHALL move the rail to the tab holding the controls
  that act on it;
- choosing to change template SHALL move the rail to the tab holding the templates;
- **deselecting SHALL NOT move it**, because a candidate who selected nothing has asked for
  nothing;
- a tab the candidate opened deliberately SHALL NOT be overridden until the selection changes
  again, so that the tab control is never a control that does not work.

Every tab SHALL be reachable at any time by operating the tab bar, whatever the selection is.

Changing tab SHALL NOT move, resize, or reflow the document.

Guidance about how to edit SHALL be presented **inside the tab it applies to**, rather than as a
separate instructional line above the document.

#### Scenario: The controls are one column of tabs

- **WHEN** the editor opens
- **THEN** the templates and the design controls are in one column beside the document, reachable
  by a tab bar naming both

#### Scenario: Selecting a line brings its controls forward

- **WHEN** a candidate selects an editable part of the document
- **THEN** the rail shows the tab holding the controls that act on it, without the candidate
  operating the tab bar

#### Scenario: Deselecting leaves the rail alone

- **WHEN** a candidate's selection is cleared
- **THEN** the rail stays on the tab it was showing

#### Scenario: A deliberate tab choice is respected

- **WHEN** a candidate with a line selected opens the templates tab
- **THEN** it stays open until the selection changes

#### Scenario: Changing tab does not move the document

- **WHEN** the candidate switches between tabs of differing height
- **THEN** the document does not move, resize, or reflow

#### Scenario: Guidance sits with what it explains

- **WHEN** the editor opens with nothing selected
- **THEN** the instruction for formatting a line appears in the design tab, and no instructional
  line appears above the document

### Requirement: The formatting controls report what is selected

The designer SHALL present its formatting controls in the **rail beside the document**, rather than
in a bar above it.

A control acting on the **whole document** and a control acting on the **selected line** SHALL NOT
be presented in the same group. Each SHALL sit under a heading naming the scope it applies to, so
that two controls drawn alike cannot be confused for one another.

The controls acting on a field SHALL be presented **when a field is selected**, in the tab the
selection brings forward. With no field selected, their group SHALL still be present and named, and
SHALL carry — in place of the controls — the instruction that reveals them, so that a candidate
learns the controls exist before knowing how to reach them.

The controls acting on a field SHALL reflect the selected field's current formatting so that the
candidate can see what is applied rather than having to infer it.

The controls acting on the selected field SHALL be **reachable without scrolling** the rail, so
that selecting a line never requires hunting for the controls that act on it.

Revealing them SHALL NOT move the document.

Changing formatting SHALL mark the document unsaved by the same rule text edits do.

#### Scenario: Field controls are absent, and explained, with nothing selected

- **WHEN** no field is selected
- **THEN** the group for the selected line is present and named, carries no emphasis, ink or
  alignment control, and states how to reveal them

#### Scenario: Field controls appear with the selection

- **WHEN** a candidate selects a field
- **THEN** the emphasis, ink and alignment controls are presented, without scrolling the rail and
  without moving the document

#### Scenario: The controls show the selected field's state

- **WHEN** a candidate selects a field that is emphasised and centred
- **THEN** the emphasis and centre controls are shown as active

#### Scenario: Document and line controls are never in one group

- **WHEN** a candidate has a line selected and both the document's and the line's colour controls
  are shown
- **THEN** they are in different groups, each under a heading naming its scope

#### Scenario: Formatting is unsaved work like any other

- **WHEN** a candidate changes formatting
- **THEN** the document reports unsaved changes, and saving stores the formatting

### Requirement: The rail chooses a template, then explains it, then reassures

The editor SHALL present the templates as a **chooser** — one card per offered template, showing
its name and a **miniature of that template's own layout**, with the selected one unmistakably
marked and an emphasised template distinguishable.

Every offered template SHALL be present in the chooser at once, without scrolling past part of it.

Each card SHALL carry a **badge stating that template's column structure**, so the templates are
told apart by the property a screening system reads differently rather than by name alone. The
badge SHALL be drawn from the catalog's structured column count, never from its guarantee text.

Two templates SHALL NOT be depicted by the same miniature. A card's miniature SHALL depict the
template that card selects, so that templates are distinguishable without reading their names.

The editor SHALL describe the **selected** template, and SHALL state that template's **page size**
there. The page size SHALL NOT be repeated on every card.

The ATS guarantees SHALL be reachable from the **badge**, which SHALL be an operable control naming
what it opens, and opening it SHALL present that template's guarantees in full. They SHALL NOT
occupy the rail until they are asked for.

The chooser SHALL render the offered templates from the served list, in the order given, and SHALL
remain a list when only one template is offered.

The default template SHALL be selected for a résumé that has never had one stored.

#### Scenario: The chooser shows what is offered, in order

- **WHEN** the editor opens
- **THEN** the chooser shows one card per offered template, in the served order

#### Scenario: The selected template is unmistakable

- **WHEN** a template is selected
- **THEN** its card is marked as selected and the description shown is that template's

#### Scenario: Each card depicts the template it selects

- **WHEN** two templates are offered
- **THEN** each card carries a miniature of its own template's layout, and the two miniatures differ

#### Scenario: Each card states its column structure

- **WHEN** the chooser is shown
- **THEN** every card carries a badge stating how many columns that template is, matching the
  catalog's structured column count

#### Scenario: The page size is stated once, with the selected template

- **WHEN** the rail is read
- **THEN** the selected template's page size appears with its description, and no card repeats it

#### Scenario: Reassurance is asked for, not scrolled past

- **WHEN** the templates tab is shown
- **THEN** the guarantees are not occupying it, and the badge that opens them is present on the
  template

#### Scenario: The guarantees are still readable in full

- **WHEN** the badge is operated
- **THEN** every ATS guarantee that template states is presented

#### Scenario: A new resume starts on the default template

- **WHEN** a résumé that has never been edited is opened in the editor
- **THEN** the catalog's default template is selected

### Requirement: Saving and exporting sit together at the end of the action bar

The editor SHALL NOT draw an action bar of its own. **Save** and **export** SHALL be presented
together in the **surrounding shell's own bar**, so that nothing stands between the editor's
controls and the document they act on.

Both actions SHALL be presented as **icon controls**, so that a row of controls is not broken by a
row of prose. Their purpose SHALL remain available as an accessible name and a tooltip.

Save state SHALL be carried by the **save control itself** — whether it is actionable, its tone, and
its accessible name — rather than by a separate status line, and SHALL still distinguish unsaved
changes, saving, saved, and failure. The state SHALL also be announced to assistive technology, so
that it is never a purely visual signal.

#### Scenario: The two actions stay together, outside the editor's chrome

- **WHEN** the editor is open
- **THEN** save and export are adjacent in the shell's bar, and the editor draws no bar of its own

#### Scenario: The actions are icons, not prose

- **WHEN** the actions are rendered
- **THEN** save and export are icon controls carrying no visible text label, and each has an
  accessible name describing what it does

#### Scenario: Save state remains legible

- **WHEN** the document has unsaved changes, is saving, has saved, or has failed to save
- **THEN** the save control distinguishes those cases through whether it is actionable, its tone and
  its accessible name

#### Scenario: Save state is not a purely visual signal

- **WHEN** the save state changes
- **THEN** the new state is announced to assistive technology

### Requirement: The editor shows the document before its chrome

The editor SHALL present the document as the **first substantial thing on the screen**. Above it
there SHALL be **no** band of controls, no page title, no duplicated back-navigation, and no
instructional line: the surrounding shell already provides the way back, and now carries the
screen's own actions too.

Guidance about how to edit SHALL be present but subordinate to the document and its controls.

#### Scenario: The document is not buried under chrome

- **WHEN** the editor opens
- **THEN** no band of controls sits above the document, and there is no page title, duplicated
  back-navigation, or instructional line

## ADDED Requirements

### Requirement: The editor does not move what the candidate is reading

Nothing the editor's chrome does SHALL move, resize, or reflow the document. This SHALL hold when
the rail changes tab, when the selected-line controls appear or disappear, and while the page is
scrolled.

The editor SHALL be **pinned to the viewport**: the surrounding page SHALL NOT scroll, and the
document and the rail SHALL each scroll **within their own pane**.

Scrolling one pane SHALL move only that pane — not the other, and not the page behind them.
Reaching the end of a pane SHALL NOT continue into whatever is behind it.

Each pane SHALL be bounded by the viewport, so that content taller than the screen is **reachable**
by scrolling that pane rather than clipped by it.

The rail SHALL remain in view as the document scrolls, rather than scrolling away from the document
it controls.

Where the layout collapses to a single column, this SHALL NOT apply: two fixed-height scrollers on a
narrow screen are worse than a page that simply scrolls.

Transitions between states of the chrome SHALL be brief. Where a candidate has asked for reduced
motion, they SHALL be instantaneous rather than merely shortened.

#### Scenario: Scrolling does not disturb the document

- **WHEN** the candidate scrolls the editor
- **THEN** the document's content does not reflow or shift position relative to itself, and the
  rail stays in view

#### Scenario: The document scrolls, and nothing else does

- **WHEN** the candidate scrolls the document to its end
- **THEN** the whole of it is reachable, and neither the rail nor the page moves

#### Scenario: The rail scrolls on its own

- **WHEN** the rail holds more than fits and the candidate scrolls it
- **THEN** the whole of it is reachable, and neither the document nor the page moves

#### Scenario: The page itself has nowhere to go

- **WHEN** the editor is open on a wide screen
- **THEN** the surrounding page cannot be scrolled

#### Scenario: Chrome of differing heights does not shove the page

- **WHEN** the rail's tabs or the selected-line controls change the rail's content height
- **THEN** the document's position is unchanged

#### Scenario: Reduced motion is honoured

- **WHEN** the candidate's system asks for reduced motion
- **THEN** the editor's transitions complete instantaneously
