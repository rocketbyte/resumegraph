## MODIFIED Requirements

### Requirement: The rail is the document's control column

The editor SHALL present every control that governs the document's appearance in **one column
beside the document**, organised as **tabs**: one carrying the **templates**, one carrying the
document's **design** — its typography and the controls for the selected line.

The column SHALL sit on the **trailing side** of the document, so that the document occupies the
position the reader returns to at the start of every line and is the first substantial thing on the
screen.

The column SHALL be presented as a **panel resting on the page** — inset from the edges of the
viewport, with its own rounded surface and elevation — rather than as a full-bleed pane welded to
the edge of the screen. It SHALL reserve its own width in the layout: the document SHALL NOT be
covered by it at any viewport width.

The **markup order SHALL follow the visual order**: the document precedes the panel, so that
reading order, tab order and visual order are the same. The panel SHALL NOT be placed by reordering
the presentation of markup that reads in the opposite sequence.

Because the document contains many editable fields, the panel SHALL be **reachable from the
keyboard without traversing the document**.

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

#### Scenario: The document takes the reading-start position

- **WHEN** the editor opens
- **THEN** the document sits on the leading side and the control panel on the trailing side

#### Scenario: The panel never covers the document

- **WHEN** the editor is viewed at any supported width where the two sit side by side
- **THEN** the document is fully visible beside the panel rather than passing underneath it

#### Scenario: Markup order matches visual order

- **WHEN** the editor's markup is read in order
- **THEN** the document comes before the control panel, matching what is seen and the order focus
  moves in

#### Scenario: The panel is reachable without tabbing through the document

- **WHEN** a candidate using only the keyboard moves focus toward the controls
- **THEN** the panel is reachable without moving focus through the document's editable fields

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

### Requirement: The editor does not move what the candidate is reading

Nothing the editor's chrome does SHALL move, resize, or reflow the document. This SHALL hold when
the rail changes tab, when the selected-line controls appear or disappear, and while the page is
scrolled.

The editor SHALL be **pinned to the viewport**: the surrounding page SHALL NOT scroll, and the
document and the control panel SHALL each scroll **within their own pane**.

The control panel SHALL be **positionally fixed**: scrolling the document SHALL NOT move it,
changing tab SHALL NOT move it, and its own content growing or shrinking SHALL NOT move it.

The panel not moving SHALL NOT make its contents unreachable. Where the panel's contents are taller
than the panel, they SHALL be **reachable by scrolling within the panel**, which SHALL NOT move the
panel itself and SHALL NOT clip what does not fit.

Only the **controls** SHALL scroll. The panel's own chrome — the tab bar and the actions — SHALL
stay in place while they do.

The panel SHALL be **vertically centred** on the screen when its contents are shorter than the space
available, rather than stretched to fill it, so that it reads as an object resting on the page.

Scrolling one pane SHALL move only that pane — not the other, and not the page behind them.
Reaching the end of a pane SHALL NOT continue into whatever is behind it.

Each pane SHALL be bounded by the viewport, so that content taller than the screen is **reachable**
by scrolling that pane rather than clipped by it.

The panel SHALL remain in view as the document scrolls, rather than scrolling away from the
document it controls.

#### Scenario: The panel does not move when the document is scrolled

- **WHEN** the candidate scrolls the document
- **THEN** the panel stays exactly where it was

#### Scenario: The panel does not move when its own content changes

- **WHEN** the panel's content grows or shrinks — a tab changes, or the selected-line controls
  appear
- **THEN** the panel stays exactly where it was, and the document does not move either

#### Scenario: Controls taller than the panel stay reachable

- **WHEN** the panel's controls are taller than the panel on a short viewport
- **THEN** the controls below the fold are reachable by scrolling within the panel, and none is
  clipped out of reach

#### Scenario: Scrolling within the panel does not move the panel

- **WHEN** the candidate scrolls the panel's contents
- **THEN** the panel's own position is unchanged, and its tab bar and actions stay where they are

#### Scenario: A short panel sits at the middle of the screen

- **WHEN** the panel's contents are shorter than the space available
- **THEN** the panel is centred vertically rather than stretched to the full height

#### Scenario: A pane's scroll does not chain into what is behind it

- **WHEN** the candidate scrolls past the end of one pane
- **THEN** the other pane and the page behind them do not move

### Requirement: Saving and exporting sit together at the foot of the control panel

The editor SHALL present **save** and **export** together at the **foot of the control panel**, so
that every control acting on the document is in one place and nothing stands between the editor's
controls and the document.

They SHALL sit **outside the panel's scrolling region**, so that scrolling the controls never
carries them out of view. An action that scrolls out of its own panel is an action the candidate
has to go looking for, and these are the two they reach for last.

The editor SHALL NOT draw an action bar of its own, and SHALL NOT depend on the surrounding shell
drawing one.

Save state SHALL be carried by the **save control itself** — whether it is actionable, its tone, and
its accessible name — rather than by a separate status line, and SHALL still distinguish unsaved
changes, saving, saved, and failure. The state SHALL be announced to assistive technology at
whatever location the control occupies, so that it is never a purely visual signal.

Neither action SHALL gain a duplicate. In particular, a **print** control SHALL NOT be presented
alongside the page-accurate PDF export, because that export **is** the print path, and two controls
for one action invite the candidate to guess which is which.

#### Scenario: The two actions sit at the foot of the panel

- **WHEN** the editor is open
- **THEN** save and export are adjacent at the foot of the control panel, below the controls, and
  the editor draws no bar of its own

#### Scenario: The actions do not scroll away

- **WHEN** the candidate scrolls the panel's controls
- **THEN** save and export stay in view, because they are outside the region that scrolls

#### Scenario: The editor needs no bar from the shell

- **WHEN** the surrounding shell presents no bar of its own
- **THEN** save and export are still present and operable in the editor

#### Scenario: Save state remains legible

- **WHEN** the document has unsaved changes, is saving, has saved, or has failed to save
- **THEN** the save control distinguishes those cases through whether it is actionable, its tone and
  its accessible name

#### Scenario: Save state is not a purely visual signal

- **WHEN** the save state changes
- **THEN** the new state is announced to assistive technology

#### Scenario: One control per action

- **WHEN** the panel's actions are rendered
- **THEN** exporting a page-accurate PDF is offered once, with no separate print control beside it
