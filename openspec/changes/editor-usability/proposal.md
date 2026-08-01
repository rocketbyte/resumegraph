# editor-usability

## Why

The editor is correct and hard to use. Every one of these is visible in the code
rather than inferred:

- **Nothing looks editable.** `EditableText` renders as plain document text until
  it is selected — no hover state, no cursor change, no affordance of any kind.
  The entire feature is announced by one sentence of prose above the document
  (`designer__hint`: "Click any line to edit it"). A candidate who does not read
  that line has no way to discover that the résumé in front of them can be
  changed at all.
- **Work is saved only when the candidate notices an icon.** Save is manual, and
  the control is an unlabelled 16px icon at the end of a formatting toolbar. The
  only thing standing between an hour of edits and losing them is a
  `beforeunload` dialog — a safety net, not a design. The endpoint is unmetered
  and makes no model call, so there is no reason for it to be manual.
- **There is no undo.** Removing a bullet is one click and permanently
  destructive. `@craftjs/core` carries an undo timeline and nothing in the
  product is wired to it. This becomes materially worse the moment sections can
  be removed.
- **Editing is mouse-only.** There is no keyboard path between fields, and
  pressing Enter at the end of a bullet does nothing — a new bullet requires
  locating a `+` in the page margin. Anyone editing a résumé at speed is fighting
  the interface.
- **The document cannot be fitted to the screen.** The canvas is a fixed `8.5in`
  (816px) beside a template rail and the app sidebar; on a 1280px laptop the page
  is clipped, and the only size control adjusts the **résumé's type scale** —
  it changes the document, not the view. A candidate who shrinks the text to see
  the whole page has silently altered their résumé.

None of this needs new architecture. It is the layer the whole product is
delivered through, and it is the cheapest remaining place to make the product
better.

## What Changes

- **Editing announces itself.** An editable field shows a hover affordance and a
  text cursor, so the document reads as editable before anything is clicked. The
  instructional sentence stops being the only signal, and shrinks accordingly.

- **Saving becomes automatic.** Edits save on a short debounce and on blur, with
  an unobtrusive, honest status ("Saving…", "Saved", and a real error state with
  a retry). Manual save remains for anyone who wants it; the `beforeunload`
  warning stays as a backstop for the error case only.

- **Undo and redo, document-wide.** Standard shortcuts, covering text, bullets,
  formatting, template and — when it exists — composition. **This reverses an
  earlier recommendation of mine:** removing the unused timeline is right, and
  leaving the product with no undo is not. With the field store from #34 it is a
  bounded stack of small snapshots, not a patch log.

- **Keyboard editing.** Tab and Shift-Tab move between fields, Enter at the end
  of a bullet creates the next one, Backspace in an empty bullet removes it and
  moves up, and Escape deselects. The mouse controls stay exactly as they are.

- **Fit to width, separate from document size.** A view zoom that never touches
  the résumé, defaulting to fitting the page in the available space, with the
  document's type scale relabelled so the two can no longer be confused.

- **A clear empty and error surface.** A run with no résumé, a failed load and a
  failed save each say what happened and what to do, in place.

## Capabilities

### New Capabilities

None. This change alters how an existing capability behaves; it introduces no
new product surface.

### Modified Capabilities

- `template-editing`: adds discoverability, automatic saving, undo/redo,
  keyboard editing, and a view zoom distinct from the document's own size.

## Impact

- **Code**: `apps/web/src/features/template/` — `nodes/*` (affordance, keyboard),
  `useDesignerState.ts` (autosave, undo stack), `FormatToolbar.tsx` (labels,
  undo/redo controls), `EditResume.tsx` (status, zoom), `designer.css`,
  `template-node.css`.
- **API**: none. `PUT /runs/:id/presentation` already exists, is owner-scoped,
  unmetered, and makes no model call. Autosave increases how often it is called;
  the debounce and the "no change, no request" rule bound that.
- **LLM cost**: **zero change.** Nothing on this route has ever called a model,
  and nothing here starts.
- **PII**: no change in exposure. The same résumé text, the same owner, the same
  endpoint. Autosave writes the same overlay more often; the undo stack is
  in-memory for the life of the screen and is never persisted or transmitted.
- **Depends on**: `editor-performance` (#34) for undo and autosave — both are
  simple over the field store and awkward over the editor library's node map.
  Discoverability, keyboard editing and view zoom depend on nothing and can ship
  first.

## Non-goals

- **No mobile editing surface.** A US Letter document on a phone needs its own
  design, and pretending otherwise with a squeezed canvas would be worse than
  saying so. Out of scope, and named rather than left implied.
- **No collaborative or multi-device editing.** Autosave is one owner, one
  session; last write wins, as today.
- **No rich text.** Formatting stays per field, as `resume-document-formatting`
  decided — no mark model, no inline styling.
- **No change to what the document looks like.** Every affordance is chrome that
  is absent when nothing is selected and absent from print.
- **No AI assistance in the editor.** No rewrite button, no suggestion. Editing
  is the candidate's own voice, and adding a model call here would be a new
  billable surface.
