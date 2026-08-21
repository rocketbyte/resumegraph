# editor-floating-rail

## Why

`editor-tabbed-rail` (#48) got the rail's **content** right — two tabs, the tab
follows the selection, changing tab never moves the document. It left the rail's
**placement** where `editor-control-rail` (#47) found it: a full-height slab
welded to the left edge of the screen, flush against the shell's sidebar.

Three things are wrong with that, and one of them is new.

- **The document's left edge is where the eye returns on every line.** A column
  of chrome there competes with the text for the one position the reader keeps
  coming back to. The résumé is the subject of this screen; on a left rail it is
  the second thing on it.
- **Two flush panes read as two panes of chrome, not as a document.** The rail
  is a slab that runs edge to edge and butts against the sidebar, so the editor
  presents three vertical bands of grey before it presents a résumé. Nothing
  about the surface says which of the three the candidate came for.
- **Save and export have nowhere to be.** `template-editing` currently requires
  them "in the **surrounding shell's own bar**". That bar was removed when the
  shell dropped its top bar, and they now sit in a floating dock at the top
  **right** of the content — exactly where a right-hand rail goes. The
  requirement describes a bar that no longer exists, and the implementation
  describes a collision.

The reference design answers all three the same way: one soft, rounded, floating
panel on the right, carrying the document's actions at its head and its controls
below, sitting over the page rather than being welded into it.

## What Changes

- **The rail moves to the right of the document.** The document takes the
  reading-start position and keeps it; the controls become a satellite of it.

- **The rail becomes a floating panel, not a pane.** A rounded, softly shadowed
  card inset from the viewport edges, over the page's own background, rather
  than a full-bleed column with a border.

- **The panel is pinned and never moves.** Scrolling the document does not move
  it, and neither does changing tab, selecting a line, or the panel's own
  content growing. **Its contents scroll inside it** when they are taller than
  it — the panel is fixed, the content within it is not, and conflating those
  two is how a control gets clipped out of reach.

- **The document's actions move into the head of the panel.** Save and export
  sit at the top of the controls that act on the same document, as the reference
  shows — which also retires the requirement placing them in a shell bar that no
  longer exists. **BREAKING** for `template-editing`: the "surrounding shell's
  own bar" requirement is replaced rather than amended.

- **DOM order follows visual order.** The document comes first in the markup and
  the panel second, so that reading order, tab order and visual order are the
  same thing. Reordering with CSS alone would leave a keyboard user meeting the
  panel before the document they are editing.

- **The panel is reachable from the keyboard without traversing the document.**
  This is the cost of the previous point and it is paid explicitly: a résumé is
  hundreds of editable fields, and a panel that can only be reached by tabbing
  past all of them is a panel keyboard users do not have.

- **Soft and clean, from the existing token scale.** Generous radius, a low wide
  shadow, one surface colour, and the space to let the groups inside it breathe.

## Non-goals

- **No new controls, and no control without a feature behind it.** The reference
  panel offers **Download, Print and Email**. This product produces a
  page-accurate PDF and ATS-safe plain text, and its PDF _is_ the print path —
  so "Download" and "Print" would be two controls for one action. There is no
  email feature at all, and `template-editing` already forbids presenting one
  that does not exist. Export keeps offering exactly what it offers today.

- **No change to what any control does.** Typography, density, theme, alignment,
  ink, the template chooser and the selected-line controls all behave exactly as
  `editor-tabbed-rail` (#48) left them. This change moves them and restyles the
  container.

- **No change to the tab behaviour.** The tab still follows the selection, still
  respects a deliberate choice, and still never moves the document. Those are
  #48's requirements and they are untouched.

- **No change to the overlay model, the document renderer, or any template.**

- **No change to how the document itself is styled.** The panel is product
  chrome and takes design-system tokens; the résumé inside it takes none, and
  that boundary does not move.

## Capabilities

### Modified Capabilities

- `template-editing`: the rail gains a **side** (right), a **presentation**
  (a floating panel that never moves, whose contents scroll within it), a
  **keyboard reachability** guarantee that pays for the new DOM order, and it
  takes over **save and export** from the shell bar that no longer exists.

No capability is added. The rail already belongs to `template-editing`, which
`editor-control-rail` (#47) and `editor-tabbed-rail` (#48) established; this
change expresses itself entirely as `MODIFIED` deltas against it rather than
introducing a second owner for the same surface.

## Impact

**Code**

- `apps/web/src/features/template/designer.css` — the grid's column order, the
  panel's floating box, and the responsive behaviour below the breakpoint.
- `apps/web/src/features/template/DocumentWorkbench.tsx` — the markup order of
  canvas and rail.
- `apps/web/src/features/template/ControlRail.tsx` — a head region for the
  document's actions.
- `apps/web/src/routes/EditResume.tsx`, `routes/GlobalResume.tsx` — save and
  export stop portalling into the shell's dock and are passed to the rail.
- `apps/web/src/shell/ScreenActions.tsx` — **unchanged, and still used**: the
  dock remains the shell's mechanism for a screen's actions; the editor simply
  stops being one of its callers. It is not deleted on the strength of one
  screen moving off it.

**Contracts and data**

- None. No schema, endpoint, stored document, or URL changes. The overlay, the
  save contract and the export formats are untouched.

**Cost**

- **Zero LLM spend.** `template-editing` already requires that editing makes no
  model call, and nothing here goes near one.

**PII**

- None added. The résumé's content is personal data and this change does not
  move, copy, or transmit any of it — it relocates the controls beside it. No
  new span, log, or payload.

**Risk**

- **"Never scrolls" read literally clips the controls.** A panel that is pinned
  _and_ refuses internal scrolling loses everything below the fold on a short
  viewport — which is the exact bug #48's pane-bounding requirement was written
  to fix. The distinction between the panel not moving and its contents
  scrolling is held by a requirement and a scenario, not by whoever implements
  it remembering.
- **A floating panel can overlay the document instead of sitting beside it.**
  If the canvas does not reserve the panel's width, the résumé slides underneath
  it and the right-hand column of every line is covered. Floating is a
  presentation, not a removal from the layout.
- **New DOM order can cost keyboard users the rail.** Document-first markup is
  correct for reading order and puts hundreds of fields between the keyboard and
  the controls. The reachability requirement is what stops that being a
  regression, and it has to ship with the reorder rather than after it.
- **Save state can lose its announcement in the move.** It is currently carried
  by the save control's own tone and accessible name, plus a live announcement.
  Relocating the control is exactly the kind of change that quietly drops the
  announcement, so the requirement restates it at the new location.
- **This change assumes the shell's top bar is gone.** That removal is
  implemented but its `app-shell` delta is **not yet written**. If the top bar
  were reinstated, the "actions move into the rail" decision would need
  revisiting — the two changes have to be sequenced and reconciled, not merged
  by accident.
