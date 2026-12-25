## Context

The editor was built in #29 on `@craftjs/core` and has been extended four times
since (#30 formatting, #31 the editor surface, #32 a second template, #33 the
compact rail). Every one of those changes narrowed what the library is allowed to
do, until what is left is a library used for none of its purpose:

| What `@craftjs/core` provides                    | Used here?                                                                                                                             |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Drag, drop, canvases, drop indicators, a toolbox | No — `LOCKED_RULES` answers `false` to all four movement predicates and `connectors.drag` is never called                              |
| A serialized node tree as the saved document     | No — `serialize.ts` stores a **domain overlay of resume field paths**, and a spec scenario forbids any component name reaching storage |
| A resolver, so a saved tree can be rebuilt       | No — nothing is ever rebuilt from a tree; the document is re-derived from `ResumeObject` + overlay on every mount                      |
| Undo/redo over a patch timeline                  | No — nothing in `apps/web` calls undo, and the timeline has no bound                                                                   |
| `setProp` as per-field state                     | **Yes** — this is the whole of it                                                                                                      |
| `events.selected` as the selected field          | **Yes**                                                                                                                                |

So the editor uses two features and pays for six, and the two it uses are the
ones a fifty-line store does better: `setProp` writes into a global node map that
every `useNode`/`useEditor` collector then re-runs against, and selection lives in
that same map, which is why a keystroke is a document-wide event.

The current per-keystroke path, in order:

1. `setProp` produces a new immer state and appends to the undo timeline.
2. Every mounted node's collector re-runs; the two document-wide collectors in
   `TemplateEditor` (`EditsReporter`, `RepaginateOnContentChange`) re-run too.
3. `editsFromNodes` walks the **entire node map** and rebuilds the overlay.
4. `onEditsChange` → `setEdits` → `settle`, whose identity changes because it
   closes over `edits` → the memo on `TemplateEditor` is defeated → the editor
   subtree re-renders.
5. `RepaginateOnContentChange`'s layout effect calls `paginate`, which measures
   the whole document up to four times, each pass reading every block's rectangle
   and then running up to three write→read correction loops.

Steps 2–5 are all proportional to the size of the document, and step 5 is
proportional to it in **forced synchronous layouts**, which is the expensive
unit. None of that is inherent to the feature: the candidate typed one character
into one field.

Two constraints bound the redesign. First, the **stored overlay must not
change** — resumes are already saved against it and #30/#31 built formatting and
the save path on top of it. Second, the next change renders **this same DOM with
this same CSS** in headless Chromium to produce the PDF, so the document's
geometry must have exactly one definition and it must be a definition CSS can
express.

## Goals / Non-Goals

**Goals:**

- Per-keystroke work proportional to the field being edited, not the document.
- No allocation that grows with the length of an editing session.
- At most one layout measurement per animation frame, and none at all when
  nothing that affects geometry changed.
- One definition of page geometry, consumed by the screen and by print — so the
  page boundary the candidate sees is the one that prints, and later the one
  Chromium renders.
- The initial editor payload carries the template on screen, not the catalog.
- No change to the stored overlay, the API, or a single rendered pixel.

**Non-Goals:**

- Undo/redo. Removing an unwired timeline is not removing a feature.
- A rendering engine change: React, the same components, the same CSS.
- Virtualizing the document. A resume is one to three pages; the cost is in
  re-measurement, not in the number of DOM nodes, and virtualizing a document
  that gets printed whole would be actively wrong.
- Any change to what the templates draw.

## Decisions

### 1. A path-keyed field store replaces the editor library

The store holds exactly two things: `overrides: Map<path, EditValue>` and
`selected: path | null`. It is created per editor mount, exposed through context,
and read with `useSyncExternalStore` **per path** — so a write to
`experience.0.bullets` notifies only the component subscribed to that path.

Fields keep their current props (`path`, `value`). The declared `value` is the
field's value **as projected at mount**; the store is consulted first and falls
back to it. That preserves today's semantics exactly — the document reads its
initial text once at mount, and a template switch remounts with a fresh
projection — while removing the global map that made a keystroke global.

_Alternatives considered._ **Keep Craft and optimize around it**: fixes the memo
and the diff but leaves the bundle, the per-node collectors and the unbounded
timeline, and keeps a page-builder as a load-bearing dependency of a product
whose central design claim is that the page cannot be built. **A reducer in
context at the editor root**: any write re-renders every consumer of the context,
which is the same document-wide cost with fewer features. **Uncontrolled
`contentEditable`**: cheapest to type into, but it puts the text in the DOM
rather than in the domain, and formatting, the overlay and the copy-out path all
read the value, not the DOM.

### 2. The overlay stores overrides, so it is never rediscovered

Today the overlay is recovered by walking every node and diffing each value
against the writer's resume. Instead the store writes through the diff: on each
write, the incoming value is compared with `readAtPath(base, path)` — already
exported from `libs/core` — and the entry is **set when it differs and deleted
when it matches**. The overrides map is therefore always exactly the overlay's
content, and `presentationEdits(base, overrides)` runs over a handful of entries
rather than every field in the document.

This preserves the two behaviours the spec requires and gets them structurally
rather than by re-derivation: an untouched document stores nothing, and restoring
a field to the writer's wording removes its edit instead of recording one that
happens to match. `libs/core` is not modified — `readAtPath`,
`presentationEdits` and `applyPresentation` are used as they are.

Consequently `onEditsChange` fires only when the overlay actually changed, which
removes the render loop in `useDesignerState` where reporting an unchanged
overlay still churned `settle`.

### 3. Selection is a path in the same store; addressability becomes structural

`selected` moves into the store as the field's **domain path**, which is what
`SelectionReporter` already converts it to before anyone outside the editor sees
it — so the toolbar contract is unchanged and one translation layer disappears.
Clearing before print becomes a store write.

`LOCKED_RULES` is deleted with the library it configured. The guarantee it stated
does not weaken; it stops being configuration. There is no drag connector, no
drop target and no movement API to refuse, so "the design is unaddressable" is
enforced by the absence of a mechanism rather than by four predicates returning
`false` — which was always the weaker half of the argument (`nodes/locked.ts`
says so itself: _"rules are configuration, and configuration is one API change
away from meaning something else"_). What actually held the guarantee —
`FORBIDDEN_NODE_PROPS`, `BOUNDED_NODE_PROPS` and the tests asserting them —
stays, unchanged.

### 4. Pagination skips the measurement it does not need

Three changes, in order of what they save:

- **A height gate.** The flow is one continuous column, so any block whose height
  changes changes the flow's height. Before measuring, one `getBoundingClientRect()`
  on the flow root is compared with the height recorded at the last pagination;
  if it is unchanged, no block can have crossed a boundary and the pass returns
  immediately. Most keystrokes do not change a line count, so most keystrokes
  now cost **one rectangle read instead of a full re-measure**.
- **Frame coalescing.** `requestAnimationFrame` replaces `queueMicrotask` for the
  measurement itself. A microtask drains before the next input event, so it never
  coalesced across keystrokes — it only ever merged the renders inside one task.
  The frame callback merges a burst of typing into one pass. The layout effect
  keeps its synchronous first pass on mount and on `measureKey` change, so the
  reader never sees an unpaginated first frame; only the _update_ path is
  deferred, and a deferred update paints the previous, already-correct pagination
  rather than a wrong one.
- **Corrections only where they are needed.** The verification loop already
  measures a residual per pushed block; it now re-reads only blocks whose
  residual exceeded the threshold, instead of every pushed block on every
  correction pass.

The multi-pass outer loop stays, and stays bounded — it exists because a
multi-column block settles to a different height once laid out (#32), and that is
still true. What changes is that it is entered far less often.

_Alternative considered._ Caching a measurement keyed on a content signature
(hash of every block's height). It requires reading every block's height to
compute the key, which is the cost the cache was supposed to avoid.

_Alternative rejected._ CSS fragmentation (`break-inside: avoid` with a real
paged container) does the whole job in one declaration on paper, but there is no
way to read where the browser put the breaks, so the on-screen sheets could not
be drawn to match. The print stylesheet already carries these rules; the measured
pagination exists to make the screen agree with them.

### 5. Page geometry is defined in CSS, read by JS

`PAGE_HEIGHT`, `PAGE_MARGIN` and `SHEET_GAP` are TypeScript constants today, and
the print rules restate the same numbers in CSS. Two definitions of the page
means the screen and the paper can disagree, and the PDF renderer would be a
third. They collapse into custom properties on the paged container — `--page-h`,
`--page-w`, `--page-margin`, `--sheet-gap` — which the sheets, the `@page` rule
and the measurement all read; JS reads them once per pass via `getComputedStyle`.

CSS is the right owner rather than TypeScript, because the print path and the
headless-Chromium path have no way to read a TypeScript constant, while both
already parse the stylesheet. This is the single fact the next change's fidelity
test binds against.

### 6. Template documents load on demand

`registry.ts` imports both template documents eagerly, so the editor chunk
carries every template in the catalog and grows with it. Each `Document` becomes
a lazily imported component behind a Suspense boundary that renders the sheet
frame, keeping the layout stable while the renderer arrives. The resolver map
disappears with the library, so the registry becomes what it describes: template
id → document.

The miniatures stay eager and stay where #33 put them — they are small, the rail
needs all of them at once, and keeping them out of the renderer modules is
exactly what let the rail be tested on its own.

### 7. The read-only document is read-only by construction

`TemplateDocument` mounts a full editor with `enabled={false}`. It instead
renders with **no store at all**, through a read-only context flag: fields render
as spans, nothing is selectable, nothing subscribes. The same components and the
same CSS still produce it, so the editable and read-only views cannot drift —
which was the point of sharing the tree in the first place — but the saved-resume
view stops paying for an editor.

### 8. Static delivery gets an explicit cache policy

`firebase.json` declares no headers, so Hosting applies its default of one hour
to everything. That is wrong in both directions: Vite's content-hashed assets
could be cached for a year and are re-fetched hourly, and `index.html` — which
names those hashes — can be served from cache for an hour after a deploy, which
is long enough for a returning candidate to load an entry document that points at
assets the previous deploy no longer serves.

The `app` target declares `/assets/**` immutable with a one-year max-age (safe
because the filename changes when the content does), and `index.html`
`no-cache` — revalidated on every load, served from cache when unchanged. This is
the same policy the marketing target should carry, but that target is not this
change's to alter.

## Risks / Trade-offs

- **Rewriting the editor's core risks losing a candidate's keystroke** → The
  store is written before the template call sites are touched, and the existing
  behaviour is pinned by tests first: the specs for selection, bullet add/remove,
  the unsaved-work indicator and template-switch preservation all exist and are
  made to pass against the new store before `@craftjs/core` is removed from
  `package.json`.
- **The height gate could miss a reflow that preserves total height** → Two
  simultaneous, exactly compensating height changes cannot come from one
  keystroke. The `ResizeObserver` and the window-resize listener remain as
  backstops, and `measureKey` (template + style) still forces a full pass, so any
  change that alters geometry wholesale bypasses the gate.
- **Deferring measurement to a frame could paint one frame of stale pagination**
  → It paints the _previous correct_ pagination, never an unpaginated document,
  and only for content that has already grown past a boundary. Mount and style
  changes keep the synchronous path.
- **Lazy template documents add a suspense boundary the print path must not
  catch mid-load** → The boundary renders the sheet frame, and export is gated on
  the document being present; a print issued before the renderer resolves is not
  reachable from the UI, since the toolbar is rendered by the same tree.
- **`nodes.spec.tsx` asserted the movement predicates and will no longer have
  them to assert** → It is replaced by the stronger assertion that no movement
  API exists on any node — no drag connector, no drop target, no reorder control
  — alongside the prop-surface assertions, which are unchanged and are what the
  guarantee actually rested on.
- **One-year immutable assets are unrecoverable if ever served wrongly** → It
  applies only to `/assets/**`, whose names are content hashes; a wrong file
  under a hashed name is not a caching failure that a shorter max-age would have
  saved.

## Migration Plan

No data migrates: no stored document, endpoint, collection, index or schema is
touched, so a deploy is a front-end swap and a rollback is the previous bundle.
The implementation order is the risk order — store, then nodes, then templates,
then delete the dependency, then pagination, then delivery — so that at every
step the editor is either wholly on the old path or wholly on the new one.

## Open Questions

- Whether the marketing target should get the same cache headers in a follow-up.
  It is a static site with the same hashing scheme, so the answer is probably
  yes, but `marketing-site` is not this change's capability to modify.
