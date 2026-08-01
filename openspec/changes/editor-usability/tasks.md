## 1. Discoverability (`apps/web`) — independent, can ship first

- [ ] 1.1 `template-node.css` — hover treatment on editable fields: a soft tint painted on a
      pseudo-element plus `cursor: text`. No border, no dimension, no layout shift.
- [ ] 1.2 The same treatment on the bullet list and the inline list, so every editable surface reads
      the same way.
- [ ] 1.3 `@media print` — assert nothing added here is printed.
- [ ] 1.4 `designer.css` / `EditResume.tsx` — the hint sentence shrinks to one short line, now that
      the document announces itself.
- [ ] 1.5 Test: hovering changes no element's position or size, and does not repaginate.
- [ ] 1.6 Test: the printed DOM contains no control, no affordance, and no chrome — the guarantee
      asserted rather than remembered.

## 2. Keyboard editing (`apps/web`) — independent, can ship first

- [ ] 2.1 Tab / Shift-Tab move between editable fields in DOM order, which is document order; no
      separate model to disagree with the screen.
- [ ] 2.2 Escape deselects and returns focus to the document.
- [ ] 2.3 Enter at the end of a bullet inserts the next and focuses it.
- [ ] 2.4 Backspace at the start of an empty bullet removes it and moves to the end of the previous;
      refused on the last remaining bullet, reusing the existing explanation.
- [ ] 2.5 All of the above ignore events while `isComposing` — the standard way keyboard handlers
      break for Chinese, Japanese and Korean input, and cheap to get right up front.
- [ ] 2.6 The `+` / `×` margin controls stay exactly as they are.
- [ ] 2.7 Tests: field order matches reading order; Enter continues a list; the last bullet is still
      protected; a composition event triggers no editing command.

## 3. View zoom (`apps/web`) — independent, can ship first

- [ ] 3.1 A view zoom over the canvas as a CSS transform — never a width change, so line breaking
      and pagination cannot depend on the size of the window.
- [ ] 3.2 Default to fitting the page in the available space; recompute on resize.
- [ ] 3.3 Never stored, never exported, never part of the presentation.
- [ ] 3.4 `FormatToolbar` — the document's scale control relabelled _Text size_ under the Document
      group, so it cannot be confused with the view.
- [ ] 3.5 Tests: zoom changes no stored value, no pagination, no export; the page fits by default in
      a narrow container.

## 4. Autosave (`apps/web`) — after #34's field store

- [ ] 4.1 `useDesignerState` — debounced save ~1.5s after the last change; flush on blur, on
      `visibilitychange` to hidden, and on navigation.
- [ ] 4.2 No request when the document equals what was last saved. The dirty rule is already a
      comparison, so this falls out rather than being added.
- [ ] 4.3 Status in plain language: _Saving…_ / _Saved_ / _Couldn't save — retry_. The error state
      persists and is actionable; it is not a toast that vanishes.
- [ ] 4.4 Manual save stays, and ⌘S / Ctrl-S triggers it.
- [ ] 4.5 `beforeunload` narrowed to the error case only — warning about work that is about to save
      itself teaches people to dismiss dialogs.
- [ ] 4.6 Tests: an edit saves with no click; navigating away flushes; an unchanged document makes
      no request; a failed save keeps the edits and offers a retry.

## 5. Undo / redo (`apps/web`) — after #34's field store

- [ ] 5.1 A bounded stack (~50) of snapshots over the undoable state: overrides, formats, style,
      template id, and composition when it exists. Small, plain, structurally shared.
- [ ] 5.2 Typing coalesces — a continuous run in one field is one step. Coalescing breaks on field
      change, on a structural action, and after a short idle.
- [ ] 5.3 Undo restores the selection along with the state, so the document returns to where the
      candidate was.
- [ ] 5.4 ⌘Z / Ctrl-Z and ⇧⌘Z / Ctrl-Y, plus visible controls in the toolbar with disabled states.
- [ ] 5.5 The stack is in memory only — never persisted, never transmitted.
- [ ] 5.6 Tests: a removed bullet returns; a sentence undoes as one step; a template switch and a
      formatting change both undo; several hundred edits leave the stack bounded.

## 6. Empty and error surfaces (`apps/web`)

- [ ] 6.1 A run with no résumé, a failed load, and a failed save each say what happened and what to
      do next, in place rather than as a dead end.

## 7. Verification

- [ ] 7.1 `openspec validate editor-usability --strict` passes.
- [ ] 7.2 `pnpm nx affected -t lint typecheck test build` passes; `format:check`, `sync:check` clean.
- [ ] 7.3 Keyboard-only pass: open the editor, reach every field, edit text, add and remove a
      bullet, undo, redo, and save — without touching the mouse.
- [ ] 7.4 Screen-reader pass over the same route: the saving state, the undo controls and the
      refusal on the last bullet are all announced.
- [ ] 7.5 Watch one person who has never seen the editor open it and change a bullet, with no
      instructions. The success criterion is that they find it without being told.
