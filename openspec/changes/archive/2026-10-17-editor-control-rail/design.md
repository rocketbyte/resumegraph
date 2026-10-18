# Design — editor-control-rail

## Context

The editor's controls are split across a starved rail and an overloaded bar. The
rail holds only the template chooser and runs out of content a third of the way
down; the bar holds two groups that end in identical six-swatch ink rows, one of
which is disabled for most of a session. `document-styling` (#36) adds three
more controls to that bar.

The question this change answers is **where** a control lives, not what it does.

## Goals / Non-Goals

**Goals**

- One place to answer "how does this document look", using space that already
  exists.
- A document control and a line control that cannot be mistaken for each other.
- Controls for the selected line that are present when they apply and reachable
  without hunting.

**Non-Goals**

- New styling capability (see proposal). Every control keeps its behaviour.
- Redesigning the chooser, the miniatures, or the template card.
- A second surface: nothing is duplicated between the rail and the bar.

## Decisions

### 1. Sections, not tabs

Tabs were the first suggestion and are the wrong instrument here, for three
reasons that are specific to this rail rather than general:

- **The space is already there.** Tabs buy vertical room, and vertical room is
  the one thing this column has a surplus of. Paying a click for space we are
  not short of is a bad trade.
- **A tab hides state.** The candidate cannot see that the document is set in
  Helvetica at 100% without opening a tab and remembering what was in it. The
  whole point of the rail is that the document's settings are legible at rest.
- **One tab would usually be empty.** "This line" applies only while a line is
  selected, which is a minority of the session. A tab that is blank most of the
  time trains people not to open it.

Sections cost nothing but scroll, and scroll is what decision 4 handles.

_What this costs:_ on a short viewport the rail scrolls where a tabbed rail
would not. Accepted, and bounded by decision 4.

### 2. The two ink rows are separated structurally, not by labelling

The defect is precise, and worth stating precisely so the fix can be checked:
the bar holds `Document` ending in six ink swatches and `Selected line` ending
in six ink swatches, **adjacent, in one horizontal strip, drawn identically**.
Both are already labelled. Labelling was the fix that did not work.

So the fix is structural. A document control and a line control never share a
group: each sits under a heading naming its scope, in a different section of the
rail, separated vertically.

**What this change does NOT claim.** It would be neater to say the two rows are
never on screen together, and that is false: while a line is selected, `Type`
and `This line` are both visible and both carry an ink row. What is true is that
they are never adjacent in one strip, never under the same heading, and that one
of them does not exist until a line is selected. That is the improvement; the
stronger claim is not made because a test would have to be written to be
untrue.

### 3. An absent section is explained, not merely absent

Today the line group is **disabled** with nothing selected. That is honest and it
teaches: a candidate can see the controls exist before knowing how to reach
them. Simply removing the group would remove that.

So the section is always present and always named. With nothing selected it
carries, in place of its controls, the instruction that reveals them — which is
the same sentence that currently sits above the document as `designer__hint`.
The instruction moves from a line the candidate reads once to the place where it
answers a question they are actually asking.

That is also what lets the hint line above the document be deleted, which is the
"editor shows the document before its chrome" requirement getting quietly better
rather than being renegotiated.

### 4. The selected line's controls are reachable without scrolling

Three stacked sections in a `13rem` column can push `This line` below the fold on
a laptop, which would mean clicking a line and then scrolling a side column to
format it — worse than the bar it replaced.

The rail is a single scrolling column, and the `This line` section is **pinned to
the bottom of the rail while a line is selected**. It is the only section whose
moment of use is triggered by an action elsewhere on the screen, so it is the
only one that cannot afford to be scrolled to.

_Alternatives rejected._ Scrolling the section into view on selection moves the
rail under the cursor at the moment of a click, which reads as the page jumping.
Collapsing `Template` on selection hides a section to make room for another and
makes the rail's shape depend on document state in a way the candidate did not
ask for.

_What this costs:_ while a line is selected, the pinned section covers the foot
of the rail's scrollable content. The rail's scrollable content at that moment
is `Template` and `Type`, both of which the candidate reached before selecting a
line.

### 5. The bar keeps save and export, and only those

The action-bar requirement currently says one bar carries the formatting
controls **and** places save and export at its end. With the formatting controls
in the rail, "one bar carrying formatting" is no longer the arrangement, so the
requirement is modified rather than quietly falsified.

What survives is the part that was doing the work: save and export sit together,
they are icon controls, and **save state is carried by the save control itself**
rather than by a status line. None of that depends on what else is in the bar.

### 6. The rail widens, and the width comes from the canvas

`13rem` is enough for a chooser and a paragraph and is not enough for a font
picker, a stepper and a six-swatch row. The rail goes to `16rem`.

The document does not pay for it: `.tpl-editor` is a fixed `8.5in` and is
already scaled down below `75rem` by the existing media queries, so the space
comes out of the canvas's slack margin. Below `60rem` the layout already
collapses to a single column and the rail stacks above the document — unchanged
by this, except that a stacked rail now carries the controls too, which is
better than a stacked rail plus a bar.

## Risks / Trade-offs

- **Discoverability of the line controls.** Addressed by decision 3, and it is
  the risk most worth watching after this ships: the current design teaches by
  showing a greyed control, and an instruction is a weaker teacher than a
  visible affordance.
- **The rail becomes the surface everything wants to be on.** Themes, density,
  accent, and whatever #36's successors add all now have an obvious home, and
  the column will fill up. The section model absorbs that better than the bar
  did, but it is not unbounded — a fourth section is the point to stop and ask
  whether the rail needs its own organisation.
- **This change relocates controls #36 has not built yet.** Sequencing is
  recorded in the proposal and a note is added to #36's tasks; the alternative —
  renumbering this change before #36 — would renumber eleven authored changes
  and rewrite their cross-references, which is the churn the ROADMAP already
  refused once for `meridian-template`.

## Migration Plan

None. No stored data, no contract, and no address changes; the editor renders
the same document from the same state with its controls in a different place.

## Open Questions

None.
