## Context

Every change to this editor so far has been about correctness — the overlay, the
formatting model, pagination, template ownership, and the architecture behind an
export. None of them asked whether a candidate can work the thing. Reading the
interaction layer, the answer is: only if they already know how.

The document renders as plain text with no affordance (`EditableText` returns a
bare `<span>` until `selected`), saving is a 16px unlabelled icon, there is no
undo wired to anything, there is no keyboard path, and the only size control
changes the résumé rather than the view.

The constraint that shapes every fix: **the document is the product**. Anything
added to make editing easier must be invisible when nothing is selected and
absent from print, or it stops being a résumé and becomes an app screenshot.

## Goals / Non-Goals

**Goals:**

- A candidate can tell the document is editable without being told.
- Work cannot be lost by not noticing a control.
- Every destructive action is reversible.
- The whole document can be edited from the keyboard.
- Seeing more of the page never changes the page.

**Non-Goals:**

- Mobile editing, collaboration, rich text, or AI assistance in the editor.
- Any change to what the printed document looks like.

## Decisions

### 1. Affordance on hover, never in the document

An editable field gets a hover treatment — a soft tinted background and a text
cursor — drawn **outside the document's ink**: no border, no layout shift, no
change to any measured dimension, and nothing at all under `@media print`. The
hover background is painted on a pseudo-element so the field's own box is
untouched and pagination cannot move because a mouse crossed the page.

This is the same discipline `EditableText` already applies to selection ("the
same box, before and after a click"), extended one step earlier — to _before the
click_, which is where discoverability actually lives.

The hint sentence shrinks to a short line, because a design that announces itself
does not also need to be explained.

_Alternative — a permanent dotted outline on every field._ Honest but ugly: it
turns a résumé into a form, and this document is meant to look like the artifact
it will become.

### 2. Autosave, with manual save kept

Saving debounces ~1.5s after the last change, and flushes on blur, on tab hide,
and on navigation. A request is made only when the overlay actually differs from
what was last saved — the dirty rule is already a comparison rather than a flag,
so this falls out of what `useDesignerState` does today.

Manual save stays. Some people press ⌘S and want it to mean something, and
keeping it costs one button that is now rarely needed.

The status line becomes plain language — _Saving…_ / _Saved_ / _Couldn't save —
retry_ — with the error state persistent and actionable rather than a transient
toast. The `beforeunload` warning is narrowed to the error case: warning someone
about unsaved work that is about to save itself is noise that teaches people to
dismiss dialogs.

_Alternative — save on every keystroke._ Needless writes for a document nobody
else is reading. _Alternative — keep manual only._ The current design, and the
reason a lost hour is one missed icon away.

### 3. Undo/redo as a bounded snapshot stack — reversing an earlier call

I recommended deleting the unused undo timeline with the editor library, on the
grounds that removing something unwired removes nothing. That was right about the
timeline and wrong about the product: an editor whose destructive actions cannot
be undone is not easy to use, and "remove a section" makes that sharply worse.

Over the field store this is small. The undoable state is the overrides map, the
formats list, the document style, the template id and (later) the composition —
all plain, small, structurally-shared data. A bounded stack of ~50 snapshots
covers a working session and cannot grow without limit, which was the specific
defect in the timeline being removed.

Text edits **coalesce**: a run of typing in one field is one undo step, not one
per character. Undo is a document action, so it also reverses a bullet removal, a
formatting change and a template switch — a candidate does not classify their own
actions and should not have to.

_Alternative — rely on the browser's native input undo._ It only works inside the
focused field, does not survive deselection, and cannot reverse a bullet removal
or a template change, which are the actions people actually need to take back.

### 4. Keyboard editing

Tab / Shift-Tab move between editable fields in document order. Enter at the end
of a bullet inserts the next one and focuses it; Backspace at the start of an
empty bullet removes it and moves to the end of the previous one — refused on the
last remaining bullet, with the existing explanation. Escape deselects.

These are the conventions of every document editor, which is the point: the least
surprising keyboard model is the one people already have. The `+` / `×` margin
controls stay for anyone who prefers the mouse.

Document order is the DOM order of the fields, so it needs no separate model and
cannot disagree with what is on screen.

### 5. View zoom, distinct from document size

A view zoom scales the canvas with a CSS transform, defaults to fitting the page
width in the available space, and is **never stored** — it is not a property of
the résumé and must not travel to another screen or into an export.

The document's type scale is relabelled from a bare percentage to _Text size_
with the document group's label, so the two controls read as what they are: one
changes the résumé, one changes the view.

A transform is chosen deliberately over changing the page's CSS width: the
document's layout, line breaks and pagination must not depend on the size of the
window it is being looked at in. Zoom changes pixels, not typesetting.

### 6. Nothing added is printed

Every affordance — hover tint, focus ring, margin tools, section controls, undo
buttons, zoom — is chrome. The print stylesheet already hides the toolbar and the
sheets; this change extends that rule and adds a test asserting that the printed
DOM contains no control, so the guarantee is checked rather than remembered.

## Risks / Trade-offs

- **Autosave can save a mistake before the candidate notices** → Undo is in the
  same change, deliberately: autosave without undo is worse than neither. Save
  writes an overlay, never destroys the writer's résumé, and every field is
  restorable to its original.
- **Autosave increases write volume on the presentation endpoint** → Debounced,
  and skipped entirely when nothing changed. Unmetered and free of model calls,
  so the cost is a Firestore write on a document that is already being written.
- **A hover affordance could shift the layout** → Painted on a pseudo-element
  with no border and no dimension change; asserted by the existing "selection
  does not shift the layout" test, extended to hover.
- **Undo could grow unbounded** — the exact defect being removed in #34 → Bounded
  stack, coalesced text edits, small snapshots over structurally-shared data.
- **Keyboard handling can fight IME composition** for candidates typing in
  Chinese, Japanese or Korean → Enter and Backspace handlers ignore events while
  `isComposing` is true. This is the standard failure and it is cheap to get
  right up front.
- **Zoom could be mistaken for the document's size control** → They are in
  different places with different labels: view zoom sits with the canvas, text
  size with the document group.

## Migration Plan

Nothing to migrate: no stored shape, endpoint, or rendered output changes.
Discoverability, keyboard editing and view zoom depend on nothing and can ship
independently; autosave and undo follow the field store in #34.

## Open Questions

- Whether the resume library should show the autosave state, so a candidate
  returning to the list can see that everything is saved without opening it.
- What a mobile-shaped editing experience should be. Out of scope here, and worth
  its own change rather than a squeezed canvas.
