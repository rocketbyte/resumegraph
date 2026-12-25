# editor-performance

## Why

The editor is the last screen a candidate touches before they export, and it is
the only screen in the product that does real work on every keystroke. That work
is currently unbounded in three separate ways, and each was measured in the code
rather than guessed at:

- **A keystroke repaginates the whole document, synchronously, several times
  over.** `PagedSheet.measure()` clears the margin on every block, reads every
  block's rectangle, then runs up to three write→read correction loops; the pass
  itself repeats up to four times. `RepaginateOnContentChange` subscribes to the
  editor library's node map, so it fires for every character typed. The
  `queueMicrotask` guard coalesces the renders **within one task** — it does not
  coalesce across keystrokes, because a microtask drains before the next input
  event. So a single character can force on the order of sixteen synchronous
  layouts of a multi-page document, and that cost is paid per character on the
  slowest machine the candidate happens to own.

- **The memo that protects the editor never holds.** `TemplateEditor` is
  memoized specifically so an unrelated re-render cannot drop the candidate's
  selection. But its `onEditsChange` prop is `setEdits`, which depends on
  `settle`, which depends on `edits` — which changes on every keystroke. The
  memo is therefore defeated by exactly the event it exists to survive.

- **The editor pays for a page-builder it deliberately refuses to use.** The
  design is unaddressable by design: no drag, no drop, no toolbox, and what
  persists is a **domain overlay of resume field paths**, never the library's
  node tree. Yet the bundle ships that library's drag-and-drop engine, its
  per-node event and DOM registry, and an **unbounded undo timeline** — no
  history bound exists, nothing in the product is wired to undo, and the patches
  accumulate for as long as the tab stays open. Every keystroke re-runs a
  collector for every node in the document and re-walks the whole node map to
  recompute the overlay from scratch.

Two smaller costs sit beside them. The read-only saved-resume view instantiates
a full editor store to show a document nobody can edit. And the app is served
with no cache policy at all — Firebase Hosting's default applies one hour to
everything, so content-hashed assets are re-fetched needlessly while a fresh
deploy's `index.html` can be served stale.

Why now: the next change renders the **same DOM and the same CSS** in headless
Chromium to produce the downloadable PDF. That makes the editor's rendered
document the artifact the product sells, so its geometry has to be exact and its
cost has to be bounded before a second consumer depends on it.

## What Changes

- **The editor library is removed.** `@craftjs/core` is replaced by a small
  field store keyed by the resume field path each editable node already carries.
  Every feature in use has a direct equivalent: node props become store entries,
  node selection becomes one selected path, and the `<Element id=… is=… path=…>`
  wrapper in each template collapses to the node itself, because `id` already
  duplicates `path`. The resolver, the serializer and the movement rules are
  deleted rather than reimplemented — nothing persisted them and nothing read
  them.

- **A keystroke costs one field.** An editable field subscribes to its own path,
  so typing re-renders that field and nothing else, instead of re-running a
  collector for every node in the document.

- **The overlay is computed from the store, not rediscovered.** The store
  already holds `path → value`, so the overlay is read directly instead of
  walking a node map on every character; the reporting callback becomes stable,
  and the memo that protects selection finally holds.

- **Memory stops growing with session length.** With the undo timeline gone,
  nothing in the editor accumulates per keystroke, and a long editing session
  ends with the same footprint it started with.

- **Pagination is coalesced, bounded, and cached.** Measurement runs at most
  once per animation frame; a pass whose geometry inputs are unchanged reuses
  the previous result instead of re-reading the layout; and the corrective
  re-measure runs only for blocks that actually moved.

- **Only the selected template's renderer is loaded.** The registry stops
  importing every template document eagerly, so opening the editor pays for the
  template on screen rather than for the whole catalog.

- **The editor's core becomes `libs/doc-editor`, holding no product knowledge.**
  The field store, selection, pagination, page geometry and the formatting
  primitives are product-free already — they address fields by path and know
  nothing about resumes — so the rewrite is the moment to draw that boundary,
  enforced by a lint rule rather than by intention. This is what makes the editor
  extractable as a standalone open-source library later, and what lets the server
  renderer reuse the paginator. The **last** resume knowledge leaves the editor in
  `document-composition` (#35), which is what turns hard-coded template sections
  into a composition the editor can render without knowing what it is rendering.

- **The read-only view stops being an editor.** A saved resume renders through
  the same components with editing switched off structurally — no store, no
  selection, no measurement of an editable surface.

- **The document's page geometry becomes one definition.** The sheet size, the
  document margin and the gap are stated once and consumed by both the on-screen
  sheets and the print stylesheet, so the boundary a candidate sees is the
  boundary that prints. This is the contract the PDF export will render against.

- **The app is served with an explicit cache policy.** Content-hashed assets
  become immutable and long-lived; the entry document is revalidated, so a
  deploy is visible immediately and a returning visitor re-fetches nothing that
  did not change.

Not breaking: no stored document changes shape, no endpoint moves, and no
Firestore collection or index is touched. `@craftjs/core` leaves
`apps/web/package.json`.

## Capabilities

### New Capabilities

None. This change alters how two existing capabilities behave under load and at
scale; it introduces no new product surface.

### Modified Capabilities

- `template-editing`: the addressability guarantee stops resting on an editor
  library's movement rules and becomes structural — there is no mechanism to
  refuse, because the mechanism is gone. Adds a bounded-cost requirement: the
  work an edit causes is proportional to the field edited, not to the document,
  and does not grow with the length of the session.
- `template-rendering`: pagination gains explicit cost and freshness
  requirements — coalesced to at most one measurement per frame, reusing the
  previous measurement when nothing that affects geometry changed — and page
  geometry becomes a single definition shared by screen and print.
- `firebase-project`: the app's static delivery gains an explicit cache policy
  for content-hashed assets and the entry document.

## Impact

- **Code**: `apps/web/src/features/template/` throughout — `TemplateEditor.tsx`,
  `PagedSheet.tsx`, `TemplateDocument.tsx`, `registry.ts`, `serialize.ts`,
  `useDesignerState.ts`, the three `nodes/*`, and the `<Element>` call sites in
  `HarvardDocument.tsx` and `ExecutiveDocument.tsx`. `nodes/locked.ts` loses
  `LOCKED_RULES` and keeps `FORBIDDEN_NODE_PROPS`/`BOUNDED_NODE_PROPS`, which
  are what the addressability guarantee actually rests on.
- **Tests**: `template.spec.tsx`, `nodes.spec.tsx` and `executive.spec.tsx`
  mount through `<Editor><Frame>` and are rewritten to mount the document
  directly — which is simpler, not harder.
- **Dependencies**: `@craftjs/core` removed. Nothing added.
- **Config**: `firebase.json` gains hosting cache headers for the `app` target.
- **Not touched**: `libs/core` (the presentation schema, `applyPresentation`,
  the template catalog and the formatting catalogs are all unchanged),
  `apps/api`, every endpoint, and every stored document.
- **LLM cost**: **zero change.** No prompt, node, model call, or model-output
  field is touched; nothing on this route has ever called a model.
- **PII**: no change in exposure. The same resume text is rendered to the same
  owner in the same browser; no new field is stored, transmitted, logged, or
  attached to a span. The field store is in-memory for the life of the screen
  and is not persisted anywhere the overlay is not already persisted.

## Non-goals

- **No change to the stored presentation.** The overlay format, its validation,
  `PUT /runs/:id/presentation`, and every resume already saved are untouched.
  Nothing migrates.
- **No visual change.** Not one template moves by a pixel; this change is about
  what the same pixels cost to produce.
- **No new template, and no change to which templates are offered.**
- **No undo/redo feature.** Removing the unused timeline removes an unwired
  capability, not a shipped one; a document-level undo, if it is ever wanted, is
  its own change with its own design.
- **No PDF export.** The export path is the next change; this one only fixes the
  geometry definition it will depend on.
- **No offline support or service worker.** Cache policy here means HTTP cache
  headers, not a second copy of the app's state.
