# document-collections — design

## 1. Reordering is a stored ordering, not a rewritten position

The obvious implementation of "move this entry up" is to move it in the array and renumber the
overlay's paths. It is also the one that loses documents: an overlay is data at rest that outlives
the base it was written against, so a renumbering is a claim about a base that may already have
changed.

The ordering is stored instead, and applied **last**:

```
applyPresentation:  appends → sections → replacements → orderings
```

Replacements land on the positions they were written against, because nothing has moved yet when
they are applied. The ordering then permutes the finished array. A `set` on `experience.1.title`
means the same thing before and after any reordering, which is what makes reordering expressible
against positional paths at all.

A slot is named by **what it is**, not by where it sits:

```ts
type Slot = { base: number } | { ref: string }; // writer's entry | this overlay's addition
```

so dropping an addition cannot shift the meaning of the slots after it, which an array of indices
would. Resolution is total by construction:

- a slot that does not resolve (base index out of range, ref never added or since dropped) is
  **dropped from the ordering**, not thrown;
- an entry the ordering does not mention is **appended in its natural order**;
- a duplicated slot keeps its first occurrence.

So every stored ordering yields a permutation of exactly the entries that exist, and a writer
re-run that changes the array's length degrades to the writer's own order rather than to a resume
that will not open — the rule `applyPresentation` already follows for a stale path.

**The editor must address the base order, not the rendered order.** A template renders display
position 0 while the field underneath it is `experience.2.title`. `Collection` therefore hands its
entry component both indices and builds paths from the base one; the display index is used for
nothing but the key and the move controls. `collectionOrder(base, edits, id)` is the single
definition of the mapping, exported from `libs/core` beside `appendedEntryRefs`, for the same
stated reason: a renderer that recomputed it would be a second definition free to disagree.

**When `document-composition` (#37) lands**, server-minted entry ids replace slot references
wholesale. `{ base: n }` becomes `{ id }`, the degradation branch for a stale base index
disappears, and nothing else in this design moves. That is why the slot type is a union rather
than a bare number: the shape that survives is already the shape written here.

## 2. Arity removes the special cases

Every question of the form "should this show an add button" is answered by one field:

| Collection                  | arity  | shape    | reorder |
| --------------------------- | ------ | -------- | ------- |
| `summary`                   | `one`  | `field`  | —       |
| `experience`                | `many` | `entry`  | yes     |
| `education`                 | `many` | `entry`  | yes     |
| `skills`                    | `many` | `entry`  | yes     |
| `certifications`            | `many` | `inline` | yes     |
| `links`                     | `many` | `inline` | yes     |
| `custom_sections[].entries` | `many` | `entry`  | yes     |
| `…bullets`                  | `many` | `bullet` | yes     |

`canAdd` is `arity === 'many'`, so the professional summary has no add control for the same reason
it has no second value — not because a template chose to omit one. A minimum arity carries the
existing bullet rule (`min: 1`) without it being written into a component.

## 3. Behaviour is headless; templates only draw

Three layers, and the boundary between the second and third is the point of the change.

```
libs/core            COLLECTIONS      data: path, item schema, arity, shape, factory
                     ordering + fold-back + placeholder rules (pure)
libs/resume-templates <Collection>    add / remove / move / canAdd / canRemove — no markup
                     Editable{Text,BulletList,InlineList}   the leaves, unchanged
templates/<id>/      <XEntry>         markup only: receives { item, basePath, displayIndex }
```

An entry component receives values and a path prefix. It is handed no mutator, is rendered
through a render prop rather than composed against context it could reach around, and lives in a
directory that may not import from `collections/`. That last is asserted by a test rather than
left to discipline, because the boundary erodes the first time someone needs a button "just here".

This is also what lets `CustomSections` go. It exists because "borrowing one template's entry
markup would render as debris in the other three" — true while entry markup is inline in a
document's JSX, false once each template names a `custom` entry component. A candidate's own
section then renders in Harvard's grid or Executive's small caps rather than in a shared neutral
layout, which is what #56 wanted and could not reach.

## 4. `@dnd-kit`, and why not the lighter option

`@atlaskit/pragmatic-drag-and-drop` is roughly a third of the bundle and is the better library in
the general case. It is the wrong one here for two reasons that are properties of this document:

- **It uses the native HTML5 drag API.** A selected editable node _is_ a `<textarea>`. Native drag
  over live text fields fights text selection, and the editor's whole premise is that a field is
  editable in place.
- **`@dnd-kit` never re-parents a node.** It transforms; the array is reordered in state. Anything
  that mutates the DOM directly — SortableJS and its descendants — fights both React and the
  paginator, and re-parenting a node during editing is exactly what #30 refused: "Craft nodes never
  remount, so a repagination cannot cost the candidate a keystroke."

It also arrives keyboard-sortable with screen-reader announcements, which matters because
`editor-usability` (#35) names "editing is mouse-only" as a defect to fix rather than to deepen.

Two constraints on its use:

- **The API is `move(from, to)` and the buttons come first.** Up/down controls and keyboard moves
  are implemented against that API with no dependency at all; drag is a second presentation over
  the identical call. If the library is ever wrong, it is removable without touching the model.
- **It loads with the editor chrome and nowhere else.** `TemplateDocument` (read-only) and the
  export renderer must not pull it. Asserted by a bundle test, because #34 removed a page-builder
  library from this exact path and nothing stops it growing back.

**Pagination is suspended for the duration of a drag.** The paginator measures where blocks land
and corrects its own predictions; live drag transforms would feed it positions nothing settles at.
One repagination on drop.

## 5. An addition's text belongs to the addition

`presentationEdits` refuses a `set` whose path does not address the writer's resume, and the
refusal is right — that comment describes a real retargeting bug. The branch that was missing is
where the value goes instead.

On save, values addressed inside an appended entry are folded into that append's own `entry`:

```
values:  { 'experience.1.company': 'Real Employer Ltd', … }
         ↓  index 1 resolves, through collectionOrder, to append ref 'add-1'
overlay: [{ kind: 'append', ref: 'add-1', entry: { company: 'Real Employer Ltd', … } }]
```

The alternative — making appended paths addressable — was rejected: it makes an addition's storage
depend on the base's length, which is the property that made this fail in the first place.

`applyPresentation` is unchanged in this respect. An addition still contributes its `entry` and no
`ref` is written into `ResumeObject`, so a template still renders the shape it always rendered.

## 6. A placeholder is an absence, enforced

A minted entry has empty fields and a `placeholder` per field. The rules are stated as properties
rather than as UI behaviour, because three surfaces have to agree:

- a field holding only its placeholder has **no value** — nothing is stored for it;
- the plain-text export writes nothing for it;
- an entry whose every field is unfilled is **omitted from the export and reported**, the same way
  `still_missing[]` reports rather than hides.

This is the mechanism `document-composition` (#37) describes for added sections. It is introduced
here because entries need it first, and #37 extends it rather than restating it.

## 7. Hide, don't delete

The candidate may remove what they added — that operation exists and is unchanged. For a
writer-produced entry the honest operation is **hide**: recorded in the overlay, absent from the
render and the export, reversible, and distinguishable by any derivation that reads the overlay.

Deleting it would leave `match_score`, the requirement audit and `still_missing[]` describing a
document that no longer exists — which is the reason #56 refused deletion outright. Hiding keeps
that refusal intact while giving the candidate the outcome they actually wanted, and it is the
same "removal is omission, not deletion" #37 states for sections.

## 8. One operation, one undo step

Adding, removing, hiding, and moving are each a single step in the bounded undo `editor-usability`
(#35) introduces, never coalesced with typing. Deleting an entry and typing a word are not the
same size of mistake, and a coalescing window that swallows the first is the one that gets noticed
in a support ticket.

## 9. Reordering can contradict the knowledge base

`GUIDE` requires reverse-chronological experience. A free reorder lets a candidate produce a
resume the product's own rulebook calls wrong. It is **permitted and flagged**, not refused: the
same "permitted with its cost stated" stance the knowledge base takes on a custom heading. The
check is a pure function over dates in `libs/core`, so the editor and any later reviewer read one
definition.
