# document-collections — tasks

Ordered so that every step leaves the suite green. The domain moves first, because the overlay's
shape is what the collection layer is written against; the data-loss fix lands before anything
that would produce more of it.

## 1. Domain — collections, ordering, and the value that was lost (`libs/core`)

- [x] 1.1 Add the `COLLECTIONS` table: path, item schema, arity, shape, `reorderable`, `min`, and
      a `mint()` factory per entry. Re-express `APPENDABLE_SECTIONS` as a projection of it.
      Assert every array-valued location in `ResumeObjectSchema` has exactly one declaration and
      every declaration resolves against the schema.
- [x] 1.2 Fold an addition's own text back on save: extend `presentationEdits` so values addressed
      inside an appended entry update that append's `entry` instead of being discarded. Keep the
      existing refusal to emit an out-of-range `set`. Regression test: add an entry, type into
      every field, save, reload — the text is there.
- [x] 1.3 Add `ReorderEditSchema` (`{ kind, collection, order: Slot[] }`, `Slot = {base} | {ref}`)
      to the overlay union. Assert every overlay written before this change parses unchanged.
- [x] 1.4 Add `HideEditSchema` (`{ kind, collection, slot }`) for writer-produced entries.
      Assert the existing rule still holds: a `drop` may name only this overlay's own addition.
- [x] 1.5 Export `collectionOrder(base, edits, id): Slot[]` — the single definition of display →
      base mapping. Assert: an unresolvable slot is dropped, an unnamed entry keeps its natural
      order after the named ones, a duplicated slot keeps its first occurrence.
- [x] 1.6 Resolve orderings and hides in `applyPresentation`, applied **after** replacements.
      Assert a `set` written before a reorder lands on the same entry after it.
- [x] 1.7 Add placeholder semantics: a field holding only its placeholder has no value; an entry
      with no filled field is omitted from `resumeToText` and reported. Assert no placeholder
      string is reachable in the text export.
- [x] 1.8 Add `chronologyWarnings(resume)` — a pure check for reverse-chronological experience,
      returning what is out of order rather than a boolean.

## 2. The collection layer — behaviour, once (`libs/resume-templates`)

- [x] 2.1 Add `collections/Collection.tsx`: headless, renders no markup, provides `items`,
      `add`, `remove`, `hide`, `move(from, to)`, `canAdd`, `canRemove` from the domain table, and
      calls a render prop per item with `{ item, basePath, displayIndex }`.
- [x] 2.2 Add the `EntryCollection` shape — the primitive that did not exist — and re-express
      `EditableBulletList` and `EditableInlineList` as `Collection` consumers so add/remove is no
      longer written inside a leaf component.
- [x] 2.3 Add the authoring chrome: margin-gutter controls, absent unless selected, asserted
      absent from print, every operation keyboard-reachable. Assert revealing them moves no block
      and changes no page count.
- [x] 2.4 Add the boundary test: no file under `templates/` imports a mutator from `collections/`.

## 3. Templates — draw only (`libs/resume-templates`)

- [x] 3.1 Harvard: replace its four hard-coded `.map()` bodies with entry components
      (`experience`, `education`, `skills`, `custom`). Its existing spec must pass unmodified.
- [x] 3.2 Executive, Meridian, Cobalt: the same, each keeping its own entry markup.
      `executive.spec.tsx`, `meridian.spec.tsx` and `cobalt.spec.tsx` pass unmodified.
- [x] 3.3 Absorb `CustomSections` into the per-template `custom` entry component and delete the
      shared neutral layout. Assert a custom section renders in each template's own pattern.
- [ ] 3.4 Extend the pagination fixtures to cover a reordered document and one whose added
      entries push it past a page boundary. **Not done** — carried, with #56's own 2.5, which is
      the same gap for custom sections.

## 4. Editor — the surface (`apps/web`)

- [x] 4.1 Remove `AuthoringGroup` from `ControlRail`; the operations move to the document. Mint
      new entries through `COLLECTIONS.mint()` with placeholders, never with values.
- [x] 4.2 Carry `reorder` and `hide` through `serialize.ts` and `useDesignerState` alongside the
      existing structural operations.
- [ ] 4.3 Make each collection operation a single undo step, never coalesced with typing.
      **Blocked on `editor-usability` (#35)**, which introduces undo. There is none to be a step
      of yet; stated here rather than silently dropped so #35 picks it up.
- [x] 4.4 Surface `chronologyWarnings` as a flag on the section, stating the cost. Not a refusal.

## 5. Dragging — one presentation over `move` (`apps/web`, `libs/resume-templates`)

- [x] 5.1 Add `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/modifiers`, restricted to the
      vertical axis, with a margin drag handle. It must call the same `move(from, to)` the
      buttons call.
- [x] 5.2 Suspend pagination for the duration of a drag; repaginate once on drop.
- [x] 5.3 Load it with the editor chrome only. Assert the read-only document bundle and the
      export path contain no drag-and-drop code.

## 6. Reconciliation (`openspec`)

- [x] 6.1 Amend `document-composition` (#37) to reference this change's placeholder semantics and
      slot references rather than introducing them, and to state that server-minted ids replace
      slot references when it lands.
- [x] 6.2 Correct `editor-structural-authoring` (#56)'s ROADMAP status, which reads planned for
      work that is implemented.
