# retire-craftjs

## Why

Craft.js is a page-builder library, and this editor is deliberately the opposite
of a page builder. The archived design that introduced it says so in as many
words: its job is "to take what Craft.js gives (node tree, per-node props,
selection state, serialization) and refuse what it also gives (drag, drop,
layout manipulation, style props)."

Three years of that refusal have made the fence larger than the thing it
fences. Across 22 files, the entire consumed surface is:

| what                       | where                 | for                       |
| -------------------------- | --------------------- | ------------------------- |
| `connectors.connect`       | 3 node components     | register a ref            |
| `node.events.selected`     | 3 node components     | is this field selected    |
| `actions.setProp`          | 3 nodes + `LinkField` | write a value             |
| `options.enabled`          | 2 places              | editing or reading        |
| `state.nodes`              | 4 places              | read every value, to save |
| `Editor`/`Frame`/`Element` | plumbing              | mount the tree            |

No canvas. No drag, no drop, no layout manipulation. No `query.serialize()`, no
history, no undo. Reordering is `@dnd-kit`. Persistence is a domain overlay that
Craft never touches.

Against that we carry `LOCKED_RULES`, `FORBIDDEN_NODE_PROPS`,
`BOUNDED_NODE_PROPS`, the `nodes.spec.tsx` assertions that no node is a canvas
and `connectors.drag` is never called, and roughly a megabyte of dependency —
`@craftjs/core` plus `@craftjs/utils`, which pulls all of lodash. Every one of
those exists to hold back capabilities the product does not want.

And the fence leaks. Two defects shipped this week were Craft artefacts rather
than product decisions:

- **Props are frozen at mount.** A link's address, typed in its popover, updated
  the field and left the document pointing at the old URL, because a Craft node
  cannot be re-rendered with new props. `registry.ts` already carries the same
  scar: "Presentation arrives by context, because Craft node props are frozen at
  mount."
- **Node identity is opaque.** `LinkField` has to scan `state.nodes` for a node
  carrying the path it wants, because the id Craft allocates is not the path and
  is not ours to know.

## What Changes

- **A field registry replaces the node tree.** A context keyed by the resume's
  own paths, holding each field's value, which field is selected, and whether
  the document is editable. `Editor`/`Frame`/`Element` go; a field registers
  itself on mount.

- **`presentationEdits` does not move.** It already takes a plain
  `Record<path, value>`, and `valuesFromNodes` becomes a read of the registry
  rather than a walk of a node map. The stored overlay is byte-identical, so no
  migration, no stored-document change, and no API change.

- **The design-is-unreachable guarantee is restated structurally.** Today it is
  "every node refuses to be dragged"; that is configuration, and `locked.ts`
  already says configuration "is one API change away from meaning something
  else". With no page builder underneath, there is no drag to refuse — which is
  the stronger form of the same promise.

- **`@craftjs/core` leaves `package.json`.**

## Non-goals

- **Not a change to what a candidate can do.** Same in-place editing, same
  selection behaviour, same overlay, same export. If this is felt at all, it is
  a defect.

- **Not a rewrite of the editing UI.** `PlainTextField` — the contenteditable
  that delivers "the same box, edited or not" — has no Craft import today and is
  not touched.

- **Not reordering.** `@dnd-kit` already owns that and is unaffected.

- **Not `presentation-context`.** Presentation-by-context was adopted because
  Craft froze props, but it is also just correct: a template asks for what it
  needs and never learns who is answering. It stays.

- **Not a new capability.** Nothing here lets a candidate do anything they
  cannot do today.

## Impact

- **PII: none.** No stored shape changes and nothing new is transmitted.

- **Cost: zero.** No model call, no request.

- **Stored documents: unchanged, and that is the fact to verify first.** The
  overlay is produced by `presentationEdits` from a path→value map; this change
  alters where that map comes from and nothing else. A document saved before and
  after must be byte-identical.

- **Bundle:** `@craftjs/core` (660K) + `@craftjs/utils` (328K) leave, along with
  their lodash dependency.

- **Owner:** `template-editing`. MODIFIED only; this introduces no capability
  and removes none.
