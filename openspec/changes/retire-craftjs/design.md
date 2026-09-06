# Design — retire-craftjs

## D1. What replaces it: a registry keyed by the résumé's own paths

Craft supplies a node tree with opaque ids, and every use of it in this codebase
immediately translates back to a résumé path. `valuesFromNodes` walks the map
looking for nodes that carry `path`. `LinkField` scans for the node whose `path`
is the one it wants. The path is already the identity; the node id is a layer
between us and it.

So the replacement is the identity without the layer:

```ts
interface FieldRegistry {
  enabled: boolean; // editing, or reading
  selected: string | null; // which path is being edited
  select(path: string | null): void;
  values(): Record<string, EditValue>; // what the save reads
  set(path: string, value: EditValue): void;
  register(path: string, initial: EditValue): () => void; // unregister
}
```

A field registers on mount and unregisters on unmount. That is the whole model,
and it is a strictly better fit than a tree, because the document's structure is
NOT addressable by design — the templates are plain JSX and always have been.
Craft was modelling a tree we deliberately never used.

## D2. Why this is unusually low-risk for a framework removal

The two things that make a framework hard to leave are usually persistence and
the UI. Both are already independent here, by earlier deliberate decisions.

**Persistence.** `presentationEdits(base, values, structural)` takes a plain
`Record<path, value>`. Decision 1 of the original design refused to store
Craft's tree — "it is template-shaped, library-shaped, and unvalidatable" — so
Craft never reaches Firestore. This change alters where `values` comes from and
nothing downstream of it.

**The editing UI.** `PlainTextField` is the contenteditable that does the work,
and its own comment explains why a `<span contenteditable>` rather than an
`<input>`: a form control "is an ATOMIC inline box … it cannot be split across
two of them", and a résumé's text wraps. It has no Craft import. `EditableText`
is a thin wrapper that supplies selection and a write function — exactly the two
things the registry supplies.

So the swap is confined to that wrapper layer.

## D3. What stops being a problem

**Props stop being frozen.** A Craft node's props are fixed at mount, which is
why a link's address had to be written into two nodes by `setProp` to make the
document's anchor follow it, and why `registry.ts` routes presentation through
context. With ordinary components, a prop is a prop.

This does NOT mean presentation moves back to props — see the proposal's
non-goals. Context is the right shape for it regardless; it just stops being
compulsory.

**Identity stops being opaque.** `LinkField`'s scan of `state.nodes` for a node
carrying a path becomes a lookup by that path.

## D4. The fence comes down, and the guarantee gets stronger

`locked.ts` exists because Craft offers dragging, dropping and layout
manipulation, and this product wants none of them. It says plainly that rules
are "configuration, and configuration is one API change away from meaning
something else", which is why `nodes.spec.tsx` asserts the structural facts
instead: no node is a canvas, `connectors.drag` is never called.

With no page builder underneath there is nothing to configure and nothing to
refuse. `LOCKED_RULES` goes. The spec's scenarios move with it — from "every
node declares it cannot be dragged" to "the editing surface has no capability to
move, add or remove anything", which is what those scenarios were reaching for.

`FORBIDDEN_NODE_PROPS` and `BOUNDED_NODE_PROPS` **stay**. They are not about
Craft: they say a field may carry `bold`, `align`, `ink` and `href` from the
catalog and may never carry a style, a class or a dimension. That rule survives
any editing mechanism, and the test that enforces it is worth more without the
library than with it.

## D5. What is genuinely lost

**Immer drafts.** `EditableBulletList` does `splice` inside `setProp`, mutating
a draft. That is the one place Craft's Immer integration is load-bearing rather
than incidental, and it becomes an explicit copy. It is three lines and a
comment, but it is the line to read twice.

**`setProp`'s throttle.** `EditableText` writes with `setProp(cb, 500)` and
leans on Craft to coalesce a burst of keystrokes. The registry needs its own
coalescing. `saveSoon` already sits beside every one of these calls doing the
same job for the network, so the shape exists; what must not happen is a write
per character reaching React state.

**Nothing else.** No history to reimplement, because none is used. No
serialization, because the overlay is ours.

## D6. Sequenced so the tests answer at every step

Not a big bang. The registry is built behind the SAME component API — a
template renders `EditableText` with the same props either way — so the swap can
be done one node type at a time with the suite green between each.

1. The registry and its provider, with nothing using it.
2. `EditableText` — the largest and most-tested node — swapped alone.
   `nodes.spec.tsx`, `collections.spec.tsx` and `template.spec.tsx` already
   assert in-place editing, the overlay and the print rules, so they say whether
   the behaviour moved.
3. `EditableInlineList`, then `EditableBulletList` (the Immer one, last of the
   three because it is the one that changes shape).
4. `LinkField`, `CustomSections`, then the four templates' `<Element>` usage.
5. `TemplateDocument` and `TemplateEditor` lose `Editor`/`Frame`.
6. `locked.ts`, `registry.ts`'s resolver, and the dependency.

The gate between every step is `editsFromNodes` producing the same overlay for
the same document. That is the one invariant that must never move, and it is
already tested.
