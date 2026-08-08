# editor-control-rail

## Why

The editor puts "how this document looks" on two surfaces, and it has starved
one and overloaded the other.

The **rail** (`13rem`) holds the template chooser and nothing else. With four
templates its content ends about a third of the way down and the remaining two
thirds are empty — measured on a 1200pt-tall window, roughly 400pt of unused
column beside a document the candidate is scrolling.

The **action bar** above the document holds everything else, and it now carries
two groups whose controls are visually identical: `Document` ends in six ink
swatches and `Selected line` ends in six ink swatches, side by side in one
horizontal strip. They are labelled, and the labels are not enough — two rows of
the same six dots, 200pt apart in the same bar, is a control that asks the
candidate to remember which is which. The second group is also **inert most of
the time**: nothing is selected until a line is clicked, so its controls sit
disabled in the bar for the whole of the rest of the session, and an
instructional line ("Click any line to edit it, then format it above") sits
between the bar and the document explaining that.

`document-styling` (#36) makes this worse rather than better: it adds a density
control, an accent control and a theme picker, and its tasks put all three into
that same bar. The bar cannot absorb them.

## What Changes

- **The rail becomes the document's control column**, organised as labelled
  sections down the space it already has:

  | Section       | Holds                                                                                         | Present                 |
  | ------------- | --------------------------------------------------------------------------------------------- | ----------------------- |
  | **Template**  | the chooser, the selected template's description and page size, the ATS guarantees disclosure | always                  |
  | **Type**      | typeface, size scale, document ink, accent, density, themes                                   | always                  |
  | **This line** | emphasis, alignment, line ink, space above                                                    | when a line is selected |

  The Template section keeps its own internal order exactly as it is today —
  chooser, then description, then guarantees closed — because that ordering is a
  requirement in force and nothing here disputes it.

- **Sections, not tabs.** The rail has the vertical room already; a tab costs a
  click and hides state, and a "This line" tab would be empty for most of a
  session. See `design.md`, decision 1.

- **A document control and a line control are never in the same group.** Each
  sits under a heading naming its scope, in a separate section, and the line
  section does not exist until a line is selected. The two six-swatch rows stop
  being adjacent strips in one bar. This is the specific defect the change
  exists to fix, so it is stated as a requirement rather than left to layout.

- **The "This line" section is always named, even with nothing selected**, and
  carries the instruction in place of its controls. Disabled controls are
  replaced by an explanation of how to reach them — which is where the
  instructional line above the document goes, so that line is removed.

- **The action bar reduces to save and export.** It stops carrying formatting,
  which is what makes it fit.

- **The selected line's controls are reachable without scrolling the rail**, so
  clicking a line never means hunting for the controls that act on it.

## Non-goals

- **No new styling capability.** Every control that exists keeps existing and
  behaves identically; this change decides **where** they live, not what they
  do. Density, accent, section spacing and themes are `document-styling`'s (#36)
  to introduce, and this change only says where #36's controls end up.

- **No change to the overlay, the save path, or anything stored.** A document
  saved before this change and one saved after are byte-identical for the same
  edits.

- **No change to the template catalog, the miniatures, or the chooser's own
  order.** The chooser is moved into a section; it is not redesigned.

- **No second control surface.** The controls move; they are not duplicated
  into both the rail and the bar.

- **No LLM call, no metering, no new endpoint, no migration.**

## Capabilities

### Modified Capabilities

- `template-editing`: the formatting controls SHALL be presented in the rail
  beside the document rather than in a bar above it, organised as labelled
  sections; a control acting on the document and a control acting on the
  selected line SHALL NOT share a group; the controls for the selected line
  SHALL appear when a line is selected and SHALL be reachable without scrolling;
  and the action bar SHALL carry save and export alone.

## Impact

**Code**

- `apps/web/src/features/template/TemplateRail.tsx` — becomes the control
  column: the existing chooser, description and disclosure move into a
  `Template` section, and the `Type` and `This line` sections join them.
- `apps/web/src/features/template/FormatToolbar.tsx` — its two groups move into
  the rail. What remains of the bar is save and export.
- `apps/web/src/features/template/DocumentWorkbench.tsx` — the wiring: selection
  and style props now reach the rail, and `designer__hint` is removed.
- `apps/web/src/features/template/designer.css`, `toolbar.css` — the rail widens
  and gains section rules; the bar loses the groups it no longer holds.

**Contracts and data**

- None. No schema, endpoint, or stored-document shape changes.

**Cost**

- **Zero LLM spend change.** This is chrome.

**PII**

- None added. The rail shows control labels and template names; no résumé text
  moves into it.

**Ordering and overlap**

- **`document-styling` (#36) owns the controls this change relocates**, and it
  is ordered first. Its requirement — _"The editor SHALL offer controls for the
  document's density, its accent colour, and the space above a section"_ — is
  **placement-agnostic** and is satisfied either way, so there is no conflict at
  the spec level and this change does not modify it. The overlap is in #36's
  **tasks**, which name `FormatToolbar`: #36 will build those controls in the
  bar and this change will move them into the rail. A forward-reference note is
  added to #36's tasks in the same pass so the sequence is deliberate rather
  than discovered.
- The **section-spacing** control is the one #36 requirement this change must
  not disturb: it is required to be presented **with its section in the
  document**, not only in a global bar, and it stays there. The rail's
  selected-line section is about one line, which is not the same control.

**Risk**

- **Removing disabled controls can remove the evidence that they exist.** The
  current bar teaches by showing a greyed group. Mitigated by keeping the
  section and its heading always present and putting the instruction where the
  controls will be — so the affordance is still visible, and what replaces it
  says how to reach it. Held by a scenario.
- **A `13rem` rail is narrow for a font picker and a six-swatch row.** The rail
  widens; the document's own width is fixed at 8.5in and the canvas already
  scales below `75rem`, so the space comes from the canvas's margin rather than
  from the document.
- **Three stacked sections can push the line controls below the fold**, which
  would make formatting a scroll away at the exact moment it is wanted. Stated
  as a requirement and solved in `design.md`, decision 4.
