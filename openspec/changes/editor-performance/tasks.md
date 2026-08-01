## 1. Pin the behaviour before moving it (`apps/web`)

- [ ] 1.1 `apps/web` — `template.spec.tsx`: assert the behaviours the rewrite must preserve, as
      behaviour rather than as implementation — typing changes the reported overlay, reverting a
      field empties it, selection reveals an input in the same box, the selection reported to the
      toolbar is a domain path, and a template switch carries unsaved typing. These pass on the
      current implementation before anything is touched.
- [ ] 1.2 `apps/web` — a test that a state change from outside the document (an entitlement
      resolving) leaves the selected field selected. This currently fails: `setEdits`'s identity
      changes on every keystroke and defeats the memo. It is the regression the store must fix.

## 2. The field store (`libs/doc-editor`)

- [ ] 2.0 Create `libs/doc-editor` (tags `scope:editor`, `type:lib`) depending on **nothing
      internal** — a lint boundary, not an intention. It holds the field store, selection,
      pagination, page geometry and the formatting primitives, all of which already address fields
      by path and know nothing about résumés. `scope:web` and `scope:templates` may depend on it.
      This is the boundary that makes the editor extractable as an open-source library; publishing
      is not in this change's scope, and holding the boundary is.
- [ ] 2.1 `libs/doc-editor` — `document-store.ts`: `overrides: Map<path, EditValue>`,
      `selected: path | null`, `subscribe(path)`, `getValue(path, declared)`, `setValue`,
      `select`, `clearSelection`. Framework-free apart from the store contract itself; no React.
- [ ] 2.2 `libs/doc-editor` — writes go through the diff, against a `baseValue(path)` resolver the
      **consumer injects**. The store deletes the override when a write matches the base and sets it
      when it differs, so the overrides map is the overlay's content by construction rather than by
      rediscovery — and the library never learns what a résumé is. `apps/web` injects
      `readAtPath(base, path)` from `@cvgs/core`; that import stays on the application side of the
      boundary.
- [ ] 2.3 `libs/doc-editor` — `document-store-context.tsx`: provider + `useFieldValue(path,
declared)`, `useFieldSelected(path)`, `useDocumentStore()`, each reading through
      `useSyncExternalStore` **per path** so a write notifies one subscriber.
- [ ] 2.4 `libs/doc-editor` — a `readOnly` flag on the same context: with it set there is no store,
      fields render as text, and nothing subscribes.
- [ ] 2.5 `libs/doc-editor` — `document-store.spec.ts`: a write that matches the base removes the
      override; a write that differs adds one; subscribers for other paths are not notified.
- [ ] 2.6 `eslint.config.mjs` — `scope:editor` depends on nothing internal; `scope:web` and
      `scope:templates` may depend on it. A test that the library imports no `@cvgs/core` type.

## 3. Nodes move off the editor library (`apps/web`)

- [ ] 3.1 `apps/web` — `nodes/EditableText.tsx`: `useNode` → `useFieldValue`/`useFieldSelected`;
      the props (`path`, `value`, `placeholder`, `multiline`) and both rendered branches are
      unchanged, so nothing about how the field looks or measures moves.
- [ ] 3.2 `apps/web` — `nodes/EditableBulletList.tsx`: same swap; add/remove and the
      last-bullet refusal keep their current behaviour, now as store writes.
- [ ] 3.3 `apps/web` — `nodes/EditableInlineList.tsx`: same swap.
- [ ] 3.4 `apps/web` — `nodes/locked.ts`: `LOCKED_RULES` deleted with the library it configured;
      `FORBIDDEN_NODE_PROPS` and `BOUNDED_NODE_PROPS` stay untouched — they are what the
      addressability guarantee actually rests on.
- [ ] 3.5 `apps/web` — `nodes/nodes.spec.tsx`: the movement-predicate assertions are replaced by
      the stronger one — no node renders a draggable element, registers a drop target, or accepts a
      positional property. The prop-surface assertions are unchanged.

## 4. Templates drop the `<Element>` wrapper (`apps/web`)

- [ ] 4.1 `apps/web` — `HarvardDocument.tsx`: every `<Element id={p} is={X} path={p} …/>` becomes
      `<X path={p} …/>`; `id` duplicated `path`, so nothing is lost. `useNode`'s `connect` on the
      root goes; the root keeps its class, its `style` and its `data-block` attributes exactly.
- [ ] 4.2 `apps/web` — `ExecutiveDocument.tsx`: the same swap, including the two-column skills
      block whose settling height the paginator corrects for.
- [ ] 4.3 `apps/web` — `registry.ts`: the resolver map goes; the registry becomes template id →
      document, with each document imported lazily (`React.lazy`).
- [ ] 4.4 `apps/web` — `executive.spec.tsx` and `template.spec.tsx`: mount the document directly
      instead of through `<Editor><Frame>`, awaiting the lazy renderer.

## 5. The editor itself (`apps/web`)

- [ ] 5.1 `apps/web` — `TemplateEditor.tsx`: `<Editor>`/`<Frame>`/`<Element>` replaced by the store
      provider and the document; `SelectionReporter` reads the store's selected path;
      `ClearSelectionOnPrint` becomes a store write; `EditsReporter` reads the overrides map.
- [ ] 5.2 `apps/web` — the overlay is reported only when it changed, so an unchanged report cannot
      churn `settle`. `presentationEdits(base, overrides)` is used as-is; `libs/core` is not
      modified.
- [ ] 5.3 `apps/web` — `serialize.ts`: `valuesFromNodes`/`editsFromNodes`/`valuesFromSerialized`/
      `editsFromSerialized` removed; `presentedResume`, `sameEdits` and `same` stay. Nothing
      downstream reads a node shape any more.
- [ ] 5.4 `apps/web` — the Suspense boundary around the lazily loaded document renders the page
      frame, so the layout does not collapse while a renderer loads.
- [ ] 5.5 `apps/web` — `TemplateDocument.tsx`: rendered read-only through the context flag, with no
      store and no measurement of an editable surface.
- [ ] 5.6 `apps/web` — `useDesignerState.ts`: `settle` no longer closes over `edits`, so
      `setEdits` is stable and the memo on `TemplateEditor` holds. Behaviour of the dirty rule is
      unchanged — it is still a comparison, not a flag.
- [ ] 5.7 `apps/web` — remove `@craftjs/core` from `apps/web/package.json`; `pnpm install`; assert
      no source file imports it.

## 6. Pagination (`apps/web`)

- [ ] 6.1 `apps/web` — `page.css`: `--page-w`, `--page-h`, `--page-margin`, `--sheet-gap` declared
      once on the paged container. The sheets, the `@media print` rules and the measurement all
      read them; the TypeScript constants are deleted.
- [ ] 6.2 `apps/web` — `PagedSheet.tsx`: read the geometry from computed style once per pass rather
      than from constants.
- [ ] 6.3 `apps/web` — the height gate: record the flow's height at each pagination and return
      immediately when a later pass finds it unchanged. One rectangle read replaces a full
      re-measure for every edit that does not change a line count.
- [ ] 6.4 `apps/web` — coalesce with `requestAnimationFrame` instead of `queueMicrotask` for the
      update path; keep the synchronous layout-effect pass for mount and for `measureKey` changes,
      so the first paint is never unpaginated.
- [ ] 6.5 `apps/web` — the correction loop re-reads only blocks whose residual exceeded the
      threshold, instead of every pushed block on every pass. The bounded outer loop stays — a
      multi-column block still settles to a different height.
- [ ] 6.6 `apps/web` — `paged.css`: the flow's transparent-paper rule is written against the
      template root generally rather than naming `.tpl-harvard`, which today leaves Executive
      painting its own paper over the sheets.
- [ ] 6.7 `apps/web` — tests: an edit that changes no height performs no block measurement; several
      changes in one frame measure once; mount and a style change measure before paint; a document
      whose layout does not settle still renders in full.

## 7. Delivery (`firebase.json`)

- [ ] 7.1 `firebase.json` — the `app` target declares `/assets/**` as
      `public, max-age=31536000, immutable` and `/index.html` as `no-cache`.
- [ ] 7.2 Verify against the emulator that the two headers are served as declared.

## 8. Verification

- [ ] 8.1 `openspec validate editor-performance --strict` passes.
- [ ] 8.2 `pnpm nx affected -t lint typecheck test build` passes; `format:check` and `sync:check`
      clean.
- [ ] 8.3 The built `designer` chunk is smaller than before by at least the editor library's
      share, and no chunk imports it. Record both numbers in the change.
- [ ] 8.4 A profiled typing session in a real browser on a throttled CPU: one field re-renders per
      keystroke, and an edit that changes no line count triggers no block measurement. Record the
      before/after.
- [ ] 8.5 A long editing session leaves no accumulating per-edit retention — checked on a heap
      snapshot after several hundred edits.
- [ ] 8.6 Print preview compared against the on-screen sheets on both templates: every printed page
      begins with the block that begins the corresponding sheet.
