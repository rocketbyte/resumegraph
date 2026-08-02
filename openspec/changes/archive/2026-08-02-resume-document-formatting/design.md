# Design — resume-document-formatting

## Context

#29 made the design unaddressable and #30 has to make part of it addressable without giving up
what that bought. The distinction this change turns on: the guarantee worth keeping was never
"the candidate cannot change anything", it was **"the candidate cannot express something the
product would have to disown"**. A bounded enum satisfies the second and not the first.

Three existing commitments still bind. `libs/core` stays framework-free and Zod is the source of
truth, so the curated sets are domain data. The overlay stays template-independent, so formatting
is expressed against resume field paths, not template internals. And the stored resume stays the
strings the writer produced, so formatting never becomes part of the text.

## Goals / Non-Goals

**Goals**

- Typeface, size and ink for the document; bold, colour and alignment for a line.
- Every reachable combination still ATS-safe, so the rail's claim survives.
- Real pages on screen, matching what prints.
- No API change, no migration, no LLM spend.

**Non-Goals**

- Inline marks, arbitrary colour/font/size, layout editing, manual page breaks (see proposal).

## Decisions

### 1. Curated sets are catalog data, not UI constants

`DOCUMENT_FONTS`, `INK_COLORS` and the scale bounds live beside `TEMPLATES` in `libs/core`, each
entry carrying its display name and the concrete CSS stack or hex it maps to.

They belong there for the same reason the plan catalog does: two surfaces will read them (the
toolbar today, #31's PDF renderer next), and a font list maintained inside a React component is a
font list the server renderer will silently disagree with. It also puts the ATS argument in one
place — a typeface is in this list because it is metrically common and parses cleanly, and that
reasoning sits next to the `ats` guarantees it upholds.

_What this costs:_ adding a font is a `libs/core` change rather than a UI tweak. That is the
intent.

### 2. Formatting is per field, keyed by the same paths the edits use

A field's format is `{ path, bold?, align?, ink? }`, addressing exactly the paths
`ResumeFieldPathSchema` already validates. So formatting inherits everything the overlay already
guarantees: template independence, owner scoping, retention, and the skip-unresolvable-path rule.

Per-word formatting was rejected on fidelity rather than effort. The product's contract is that
`result.resume_object` holds the strings the model produced and the overlay holds the strings the
candidate typed. A mark model makes a bullet no longer a string — it becomes text plus ranges, and
every consumer that reads bullets today (`resumeToText`, the ATS copy-out, #31's renderer) must
either learn marks or silently drop them. Per-field formatting keeps every one of those readers
correct with no changes at all.

### 3. `formats` is a list, for the reason `edits` is

`RunStore.update` writes through Firestore's `set(…, { merge: true })`, which deep-merges maps: a
candidate who cleared a field's bold would drop the key and Firestore would faithfully keep the
old value. Arrays are replaced wholesale. Paths are unique within the list.

A format whose flags are all absent is not stored at all — clearing formatting removes the entry,
so an untouched document stores nothing and the overlay stays a record of intent.

### 4. Presentation reaches the document by CONTEXT, not by node props

This one was learned the hard way, and it is the difference between a toolbar
that works and one that appears to do nothing.

`<Frame>` children are Craft.js's **initial** node tree. Craft reads that JSX
once, when it creates the nodes, and every prop thereafter lives in its own
store. So `<Element is={Document} style={style}>` froze the style at mount:
choosing Garamond updated React state, re-rendered the tree, and changed nothing
on screen until something forced a remount.

Presentation therefore arrives through a React context that the document and the
editable nodes read directly. That is also the honest model — formatting is
presentation OVER the document, not part of it. **Craft owns the text, and only
the text.** Anything else placed in its store cannot then be changed live.

The same fact bites pagination: a keystroke re-renders a Craft node without
re-rendering anything above it, so neither new `children` nor a `ResizeObserver`
is a reliable signal that content changed. Repagination is driven by subscribing
to Craft's node map — the one thing that actually tracks the page.

### 5. Style reaches the document as CSS custom properties

The style object sets `--h-font`, `--h-scale` and `--h-ink` on the template root; every rule in
`harvard.css` already reads its values from that root. So the stylesheet stays the single place
the design is decided, and applying a document style is one inline `style` on **one** element that
the template itself owns — not a prop threaded through nodes.

Per-field formatting is different: it is per node, so the three editable nodes accept `bold`,
`align` and `ink`. They map them to fixed class names (`is-bold`, `is-center`, …) and a single
`--f-ink` variable. A node still cannot receive a `style` object or a `className`; it receives a
value from an enum and the stylesheet decides what that means.

_Why the scale is a multiplier, not a point size:_ the template's type scale is a set of related
sizes (17pt name, 11pt heading, 9.6pt body) whose relationships are the design. A multiplier
preserves them; a point size would let the candidate set the body larger than the headings.

### 6. Pagination pushes content, it never re-parents it

The obvious implementation — measure blocks, then render each page's blocks into its own page
container — moves DOM nodes between parents when a break shifts. Under Craft.js those nodes are
linked nodes holding the candidate's edits, and re-parenting risks remounting them against their
JSX-supplied initial props. Losing typing to a repagination would be the worst bug this feature
could have.

So the flow is **never restructured**. The document renders as one continuous column; a layout
effect measures each top-level block against the usable page height and, where a block would
straddle a boundary, pushes it down by adding top margin so it starts on the next sheet. The pages
themselves are inert absolutely-positioned sheets rendered _behind_ the flow, purely decorative
and carrying no content.

The result: content nodes never change parent, never remount, and never lose state — pagination is
a set of numbers applied to elements that were already there. It also degrades honestly: if
measurement fails or has not run, the reader sees a continuous document rather than a broken one.

_What this costs:_ the offsets are written to DOM elements from a layout effect rather than
rendered from state, because the blocks live inside the template's own render and threading offsets
through would put pagination into every template. It is contained to one component.

**Measurement is batched.** All margins are cleared, the natural layout is read in a single pass,
and every push is derived arithmetically from it — pushing a block down by `p` shifts everything
after it by exactly `p`. Reading and writing alternately would force the browser to lay the document
out again once per block, on every keystroke. Calls coalesce to one measurement per task with a
**microtask**, never a frame or a timer: an earlier frame-based guard latched shut when its callback
did not run and stopped repaginating altogether, which is the failure mode a background tab
produces.

### 7. The lock becomes "no arbitrary presentation", and stays enforced

`FORBIDDEN_NODE_PROPS` keeps `style`, `className`, `class`, `width`, `height`, `margin`,
`padding`, `font`, `fontFamily`, `fontSize`, `background` — everything through which a caller could
express something unbounded. It loses `color` and `align`, which are now the enum-valued `ink` and
`align`.

The test correspondingly asserts that the props a node accepts are enum-valued: `BOUNDED_NODE_PROPS`
names each allowed formatting prop with the catalog type its values must come from, and the test
reads `formatting.ts` to confirm none of them is a raw string.

One exception is written into the test rather than waved through: the DOCUMENT accepts
`style?: DocumentStyle` — a typeface id, an ink id and a scale, not a CSS style object. It is the
one place presentation legitimately enters, it enters once at the template root, and every value in
it is vetted. A `style` prop typed as anything else still fails.

Nodes are still never canvases and `connectors.drag` is still never called, unchanged.

## Risks / Trade-offs

| Risk                                                              | Mitigation                                                                                                                                      |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| A late-loading webfont shifts a measured page break               | Only system-stack fonts are offered (Decision 1), so there is nothing to load; measurement re-runs on resize and on style change                |
| Measured pagination disagrees with the browser's print pagination | Both use the same page height and the same "don't split an entry" rule; the print stylesheet stays authoritative and #31 removes the dependency |
| A candidate scales to 120% and spills to a third page             | Bounded and reversible, and the page view makes it visible immediately — which is the feature                                                   |
| Formatting props reopen the design surface by degrees             | The prop surface is enum-typed and asserted by test; a future free-form prop fails the suite                                                    |

## Migration Plan

None. Both new fields are optional; a presentation stored by #29 renders identically because
absent style means template defaults and absent formats means no per-field formatting.

## Open Questions

None blocking. Whether a second template should be able to _narrow_ the offered sets — a template
that only reads well in a serif, say — is deferred until a second template exists to want it.
