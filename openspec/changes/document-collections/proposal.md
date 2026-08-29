# document-collections

## Why

`editor-structural-authoring` (#56) gave the overlay three structural operations and wired them
to three named rail actions. The operations are sound. The surface built on them is not, and the
gap between the two loses a candidate's work.

**A candidate who adds an entry and types into it saves nothing they typed.** `presentationEdits`
keeps a replacement only when its path `addressesBase` — and an appended entry lives at an index
past the end of the writer's array, so every field of it fails that test and is dropped. The
`append` edit keeps whatever `ControlRail.addExperience` minted it with. Observed against the
current build:

```
overlay after typing:  [{ kind: 'append', ref: 'add-1', section: 'experience',
                          entry: { company: 'Organisation', title: 'Role',
                                   start: '2024-01', end: 'Present',
                                   bullets: ['What you did.'] } }]
rendered experience[1]: { company: 'Organisation', title: 'Role', … }
```

The filter is correct about what it refuses — an out-of-range `set` would retarget the next time
the writer produced a résumé of a different length, which is what its comment says. What is
missing is the other half: an addition's text belongs to the addition, and nothing writes it
there. So the entry renders, and exports, as the placeholder it was minted with.

**Those placeholders are stored content.** `'Organisation'`, `'Role'`, `'2024-01'` are values, not
guidance: they persist, they enter the plain-text export, and they print. `EditableText` has
carried a `placeholder` prop documented as "never saved" since #29 and the authoring path does not
use it. The product's one inviolable rule is that it never states what it cannot ground, and this
states a job at an organisation called Organisation.

**Authoring reaches two sections out of six.** `APPENDABLE_SECTIONS` is `['experience',
'education']`. A candidate cannot add a skills group, a certification, a link, or an entry to a
custom section they themselves declared — and the last of those is not a policy, just a gap.

**The logic is written once per place it appears, and the templates carry it.**
`EditableBulletList` owns add and remove for bullets; `ControlRail` owns them for entries; nothing
owns them for the rest. Each of the four templates hard-codes `resume.experience.map(…)` and the
entry markup inside it, so a fifth collection is four document edits, and `CustomSections` renders
in a "neutral layout" its own comment apologises for, because borrowing one template's entry
markup "would render as debris in the other three".

**Nothing can be reordered.** #56 excluded reordering, and gave a reason that was true of the
mechanism it had: the overlay addresses fields by position, so moving an entry would retarget every
edit stored against it. That reason does not survive storing the _permutation_ instead of rewriting
the positions — see `design.md`, decision 1.

## What Changes

- **A collection becomes a thing in the domain.** `libs/core` gains a `COLLECTIONS` table — for
  each repeatable location in `ResumeObject`: its path, its item schema, its arity, the shape it
  renders as, whether it may be reordered, and how a blank item is minted. `APPENDABLE_SECTIONS`
  becomes a projection of it. **Arity is what removes the special cases**: `summary` is
  `arity: 'one'`, so no add control renders for it, not because a template omits one but because
  there is nothing to add to.

- **An addition keeps what the candidate types into it.** Values addressed inside an appended
  entry are folded back into that append's `entry` on save, rather than discarded. The refusal to
  emit an out-of-range `set` is unchanged — this is the branch that was missing beside it.

- **A new entry arrives as guidance that can never become content.** Minted items carry
  placeholders through the existing `placeholder` prop, never values. A field still holding its
  placeholder is empty: it is not stored, not exported, not extractable. An entry whose every field
  is still placeholder is omitted from the export and reported, so nobody sends an employer a job
  at "Organisation".

- **Add and remove move into the document, and generalise.** Every collection gets the same
  affordance in the same place — the margin gutter, out of the document's flow, on the rule #29
  set for the bullet tools so that revealing a control cannot move a line of the page. The rail
  action list goes away; the operations behind it do not.

- **Entries can be reordered within their section.** A `reorder` edit stores an ordering of
  **slot references** — a base index or an addition's `ref` — and is applied last, after
  replacements have already landed on the positions they were written against. Reordering is
  therefore expressible without minting an identifier for anything, and an ordering that no longer
  fits its base degrades to the writer's order rather than to the wrong text.

- **Behaviour and presentation are separated, once.** A headless `Collection` in
  `libs/resume-templates` owns add, remove, move, and every rule governing them, and renders no
  markup. A template supplies an **entry component per collection shape** and nothing else — it
  cannot add, cannot remove, and cannot reach a mutator. Four hard-coded `.map()` bodies become
  one interpreter plus per-template entry components, and `CustomSections` stops needing a neutral
  layout: a custom entry finally renders in the template's own.

- **Removal stays asymmetric, and gains the honest second half.** The candidate may still remove
  only what they added — the score, the requirement audit and `still_missing[]` are derived
  against the writer's content. A writer-produced entry the candidate does not want is **hidden,
  not deleted**: recorded in the overlay, absent from the render and the export, reversible, and
  visible to the derivations as a hidden entry rather than a missing one.

## Capabilities

### Modified Capabilities

- `domain-model`: the `COLLECTIONS` table, the `reorder` and `hide` operations, placeholder
  semantics for a minted entry, and the fold-back of an addition's own text.
- `template-editing`: authoring is offered per collection in the document rather than as a fixed
  list of rail actions; reordering within a section becomes permitted and bounded; the locked-node
  guarantees of #29 are restated in the terms that survive — no node accepts presentation, and
  reordering is a stored ordering, never a drop target.
- `template-rendering`: a template declares entry components per collection shape instead of
  hard-coding which collections exist and how each is iterated.

## Impact

- **Code.** `libs/core` (`template.ts` — collections table, `reorder`/`hide`, fold-back in
  `presentationEdits`, ordering resolution in `applyPresentation`; `resume-text.ts` — placeholder
  omission in the text export). `libs/resume-templates` (new `collections/` layer; the four
  documents lose their iteration and gain entry components; `CustomSections` is absorbed).
  `apps/web` (`ControlRail` loses `AuthoringGroup`; `serialize.ts` folds addition text back;
  `useDesignerState` gains collection operations as undo steps).

- **Reconciliation with `document-composition` (#37).** #37 orders and adds/removes **sections**;
  this change orders and adds/removes **entries within** a section — different operations on
  different lists, and neither expresses the other. Two boundaries are named here so #37 does not
  re-introduce them: **placeholder semantics are introduced by this change** for entries, and #37
  extends them to sections with a `MODIFIED` delta rather than an `ADDED` one; and #37's
  server-minted entry ids **replace** this change's slot references, which is a strict
  simplification — a slot reference becomes an id and the resolution rule stops needing its
  degradation branch. #37's proposal is amended in the same pass to say so.

- **Reconciliation with `editor-structural-authoring` (#56).** #56's spec says the editor offers
  "no means of reordering a section" and that authoring is offered as named rail actions. Both are
  replaced here, in a `MODIFIED` delta against the requirement that states them. #56's structural
  operations, its authorship marking, and its asymmetric removal are kept unchanged.

- **Adapters and ports.** None. No port, no adapter, no endpoint, no collection, and no provider
  is touched; the overlay travels the `RunStore` path it already travels.

- **LLM spend.** Zero. No prompt, node, model call, or model-output field is touched. Nothing here
  enters the pipeline.

- **PII.** Every value this change makes storable is résumé text — the densest personal data in
  the product. It lives in the presentation overlay on the run document, in the same owner scope,
  under the same retention, deleted by the run deletion `pii-retention-deletion` (#28) already
  performs. No new collection, no new identifier, no new retention path. A placeholder is not
  personal data because it is never a value; that is the property the export omission enforces
  rather than assumes.

- **Dependencies.** One: `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/modifiers`, loaded
  **only** with the editor chrome. The read-only document and the export renderer must not pull
  it — asserted, not intended. See `design.md`, decision 4 for why this library and not the
  lighter one.

## Non-goals

- **No page builder.** Nothing becomes a drop target, no palette appears, and no node accepts a
  style, class, colour, or dimension. Reordering is a stored ordering of a known list, not a
  position on a page — the set of documents a candidate can produce stays the set the templates
  can render.
- **No reordering of sections.** That is `document-composition` (#37), and this change must not
  pre-empt it.
- **No deletion of writer-produced content.** Hiding is reversible and visible; deleting is not,
  and the derivations are entitled to their subject.
- **No AI-written entries.** An entry the candidate adds is theirs to write. Generating its
  content would be inventing experience.
- **No rich text.** Formatting stays per field, as `resume-document-formatting` (#30) established;
  a collection is a list of fields, not a mark model.
