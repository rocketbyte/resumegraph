# editor-floating-rail — design

## Context

The editor today (`designer.css`) is a two-column grid, `17rem minmax(0, 1fr)`,
rail first. The page does not scroll; each pane owns its scrollbar with
`overscroll-behavior: contain`. That containment is `editor-tabbed-rail`'s (#48)
"the editor does not move what the candidate is reading", and it is correct —
this change keeps every part of it and changes where the rail sits and what it
looks like.

What is inherited and must not be broken:

| From | Property                                                                                         |
| ---- | ------------------------------------------------------------------------------------------------ |
| #48  | The tab follows the selection; a deliberate tab choice holds                                     |
| #48  | Changing tab never moves, resizes, or reflows the document                                       |
| #48  | The page does not scroll; each pane is bounded by the viewport                                   |
| #48  | Content taller than a pane is **reachable**, not clipped                                         |
| #47  | A control acting on the document and one acting on the selected line are never in the same group |
| #47  | The rail's width is **fixed**, so its 2-up card grid does not reflow                             |

One thing is inherited and is now false: save and export sit "in the surrounding
shell's own bar". The shell no longer draws one — they are in a floating dock at
the top right of the content area, which is where this change puts the rail.

## Goals / Non-Goals

**Goals:**

- The document occupies the reading-start position.
- The rail reads as a panel resting on the page, not as a second pane of chrome.
- The panel's position is invariant: nothing the candidate does moves it.
- Everything in the panel stays reachable, including on a short viewport.
- Reading order, tab order and visual order agree.
- Save and export get a home that exists.

**Non-Goals:**

- Changing what any control does, or the tab behaviour that governs them.
- Adding a control the product has no feature for (see D4).
- Touching the overlay model, the renderer, or any template.
- Restyling the résumé. The panel is chrome and takes tokens; the document is
  not and takes none.

## Decisions

### D1. The rail moves to the right, and that is a decision about the document

**Decision.** `grid-template-columns` becomes `minmax(0, 1fr) <rail>`.

**Why.** The left edge is where the eye returns at the start of every line. A
control column there is placed where the document's most-used position is, and
the résumé becomes the second thing on a screen that exists to show it. Putting
the rail right also stops the editor opening with three vertical bands of grey —
sidebar, rail, canvas — before it shows anything the candidate came for.

**Alternatives considered.**

- **Keep it left, restyle only.** Rejected. It addresses the slab but not the
  competition for the reading-start position, which is the more expensive of the
  two problems.
- **Let the candidate choose the side.** Rejected. A preference is the answer
  when a decision is genuinely balanced; this one is not, and a stored side is a
  second layout to keep working forever.

### D2. DOM order follows visual order, and reachability pays for it

**Decision.** The canvas is first in the markup and the rail second. **Not** CSS
`order` or `direction` tricks. Alongside it, the rail is reachable from the
keyboard without traversing the document.

**Why.** Visual order and DOM order diverging is the classic reordering bug: a
screen-reader user and a keyboard user get a sequence nobody designed, and it is
invisible to everyone reviewing the change in a browser. Reordering the markup
keeps all three orders identical.

The cost is real and specific: a résumé is hundreds of editable fields, so
"tab to the controls" becomes "tab past the whole document". That is why the
reachability requirement is in the same change rather than a follow-up — the
reorder without it is a regression for exactly the users the reorder was
supposed to help.

**Alternatives considered.**

- **`order: 2` on the rail, markup unchanged.** Rejected, above.
- **Reorder and leave reachability to a later change.** Rejected. The two are
  one decision; splitting them ships the cost without the mitigation.

### D3. Pinned panel, scrolling contents — the distinction is the whole thing

**Decision.** The panel's box is fixed relative to the viewport and never
translates. Its **contents** scroll within it when taller than it.

**Why.** "A floating component that never scrolls" is the intent, and read
literally it deletes every control below the fold on a laptop. #48 already
fought this exact bug from the other direction — the canvas grew past the
viewport and the foot of the résumé was clipped out of reach — and the answer
then is the answer now: bound the box to the viewport and let the content inside
it scroll.

So the requirement is written as two clauses that are easy to conflate and must
not be: **the panel does not move**, and **its contents remain reachable**. A
scenario asserts each.

**Consequence.** The panel needs a `max-height` tied to the viewport and its own
scroll container, with `overscroll-behavior: contain` so a flick past the end of
the controls does not chain into the document behind them — the same guard the
two panes already use.

### D4. The actions move into the panel's head, minus the ones we cannot honor

**Decision.** Save and export sit at the top of the panel. The editor stops
portalling them into the shell's floating dock.

**Why.** They act on the document, and so does everything else in the panel;
they were only ever elsewhere because the shell had a bar to put them in. It
does not any more, and the dock they moved to occupies the same corner a
right-hand rail does. Putting them in the panel's head resolves a collision and
a stale requirement at once, and it is what the reference does.

**What is deliberately not copied.** The reference panel offers **Download,
Print and Email**:

- **Print** is not a third thing. This product's page-accurate PDF _is_ the
  print path (`window.print()`), so shipping both would be two controls for one
  action — with the two most likely to be confused for each other.
- **Email** has no feature behind it at all. `template-editing` already forbids
  presenting a control the product cannot honor, and a spec that copied a
  reference into a promise would be the first place that rule broke.

Export therefore keeps offering exactly what it offers today: the PDF, the
plain text, and the honest naming of the format the product does not produce.

**Consequence.** `ScreenActions` is **not** deleted. `GlobalResume` and
`EditResume` both move off it, but it remains the shell's mechanism for a
screen's actions, and removing a mechanism because its current callers moved is
how the next screen ends up inventing a private one.

### D5. Soft and clean means the token scale, not a new one

**Decision.** Generous radius, **layered** elevation, inset from the viewport
edges, with the groups inside separated by space rather than by rules.

Depth comes from a _relationship between surfaces_, not from a single shadow.
The panel carries two shadows at once — a tight contact shadow saying it touches
the page and a wide ambient one saying how far it stands off it — and inside it
the tab track is **recessed** so the sliding pill reads as raised out of it. The
action head sits on its own recessed surface, giving the panel three depths
rather than one. A flat pill on a flat track is neither raised nor sunken, and
one wide shadow under a flat shape reads as a smudge rather than as elevation.

**Why.** The workspace already has a radius and elevation scale, and the marketing
pricing cards were softened from the same one — two surfaces reaching for
"soft" independently is how a product ends up with two visual languages. Nothing
here introduces a value: every layer is a **composition of existing tokens**,
and the recesses are tinted from the border token so they follow the theme
rather than assuming a light one.

**Consequence.** The panel's separation from the page comes from elevation and
inset, so the border it currently needs as a full-bleed pane can go: a card that
is both shadowed and outlined reads as heavier than either.

## Risks / Trade-offs

- **The panel overlays the document instead of sitting beside it** → the canvas
  column must reserve the panel's width. Floating is presentation; the panel
  stays in the layout, and a requirement says the document is never covered.
- **"Never scrolls" is implemented literally and clips the controls** → D3, held
  by two scenarios that separate "does not move" from "stays reachable".
- **Keyboard users lose the rail behind the document** → D2's reachability
  requirement, shipped in the same change as the reorder.
- **Save state loses its announcement while being relocated** → the requirement
  restates the announcement at the new location rather than assuming it survives
  the move.
- **Below the breakpoint a floating card is the wrong shape.** The panes already
  stack and the containment is already lifted there; the panel must become an
  ordinary block in that layout rather than a card floating over a phone.
- **This change assumes the shell's top bar is gone**, and that removal has no
  spec delta yet. Reinstating the bar would reopen D4. The two must be sequenced
  deliberately.

## Migration Plan

No data migration — no schema, endpoint, or stored document is touched, and a
rollback is a revert.

The order that matters within the implementation: the reorder (D2) and the
reachability guarantee land together, and the actions move (D4) only once the
panel has a head to receive them — otherwise there is a commit where save and
export exist in neither place.

## Open Questions

- **How wide should the panel be?** It is 17rem as a flush pane. As an inset
  card with its own padding it will read narrower at the same number, and #47's
  reason for a fixed width — the 2-up template grid must not reflow — sets a
  floor rather than a value. Worth settling against the real template cards
  rather than in the abstract.
- **Does the save control keep its icon-only presentation in the panel's head?**
  It is an icon today because it sat in a row of controls that prose would have
  broken. In a panel head with room for a labelled button, the reference's
  labelled treatment may read better — and `template-editing` currently requires
  icon-only, so changing it is a requirement change rather than a styling one.
