# Design — resume-template-editor

## Context

A finished run holds a `ResumeObject`: name, contact, links, headline, summary, `skills[]`,
`experience[]` (each with `bullets[]` and `tech[]`), `education[]`, `certifications[]`. It is
already the right shape for a template — that was the point of emitting a structured object
instead of a text blob — and nothing has ever rendered it as a document.

Three existing commitments constrain everything below.

1. **Zod is the single source of truth**, and `libs/core` is framework-free. Whatever persists
   must be a domain object validated by a schema in `libs/core`, not a UI library's internal
   representation.
2. **Template switching costs zero tokens and is a data operation** (`config.yaml`, ROADMAP).
   Whatever persists must therefore be template-independent.
3. **The writer's output is the grounding record.** The product's defining claim is that it
   asserts only what the resume or the candidate supports. An edit is the candidate speaking, which
   is grounded — but it must remain distinguishable from what the model wrote.

Craft.js enters as a UI mechanism for constrained inline editing. It is a page-builder library,
and this is deliberately the opposite of a page builder, so the design's main job is to take what
Craft.js gives (node tree, per-node props, selection state, serialization) and refuse what it
also gives (drag, drop, layout manipulation, style props).

## Goals / Non-Goals

**Goals**

- A resume that looks like a résumé — on screen and on paper — in one named, chooseable template.
- Text the candidate can correct in place, with the design unreachable.
- A persisted edit that survives a template switch and never overwrites the model's output.
- Adding template #2 = one catalog entry + one renderer file.
- Not one token of LLM spend.

**Non-Goals**

- Server-side PDF/LaTeX rendering (#30, #31).
- A second template, a component palette, section reordering, or user-authored templates.
- Model assistance inside the editor (see Decision 6).
- Edit history or versioning.

## Decisions

### 1. Persist a domain overlay, not the Craft.js tree

`query.serialize()` returns Craft.js's node map: `{ "ROOT": { type: {resolvedName}, props, nodes,
linkedNodes, ... } }`. It is the obvious thing to store — one field, one call, done — and it is
the wrong thing to store, for three reasons.

It is **template-shaped**. The tree for the Harvard template has Harvard's nodes in Harvard's
order. Storing it makes "same resume, different template" a migration between two UI trees instead
of a re-projection of one resume, which breaks the roadmap's zero-cost template-switching claim on
the day template #2 lands.

It is **library-shaped**. `resolvedName` is a key in a React resolver map. Renaming a component
invalidates stored documents. A Craft.js major version changes what the database means. That is a
framework detail reaching all the way into Firestore, in a codebase whose stated rule is that
framework code appears only as an adapter behind a port.

It is **unvalidatable**. `ResumeObjectSchema` cannot say anything about a node map. The single
source of truth would stop covering the thing the product ships.

So the tree is a **derived transport**. Each editable node carries a `path` prop naming a location
in `ResumeObject` (`"summary"`, `"experience.2.bullets"`, `"skills.0.items"`). On save, the
serialized tree is walked, `{path → value}` pairs are collected, compared against the run's
`resume_object`, and only the differences persist:

```jsonc
{
  "template_id": "harvard",
  "edits": [
    {
      "path": "experience.0.bullets",
      "value": ["Designed and implemented …", "…"],
    },
    { "path": "headline", "value": "Senior Backend Engineer" },
  ],
  "updated_at": "2026-07-31T…",
}
```

`edits` is a **list, not a keyed map**, and that is a storage decision rather than a taste one.
`RunStore.update` writes through Firestore's `set(…, { merge: true })`, which deep-merges maps: a
candidate who restored the writer's original wording would drop that key from the overlay and
Firestore would faithfully keep the old one, so an edit could never be undone. Merge replaces an
array wholesale. (It also disposes of the question of dots in Firestore map keys, which every
path would have carried.)

Reading is `applyPresentation(result.resume_object, edits)` — a pure function in `libs/core` that
replaces the value at each path and re-validates with `ResumeObjectSchema`.

_What this costs:_ the mapping layer (`serializeToEdits`) is code that would not exist if we
stored the tree, and it must be kept in step with the node set. It is ~40 lines and one test file,
and it buys template independence, schema validation, and a database that owes nothing to a
front-end library.

_Also rejected:_ storing the whole edited `ResumeObject` rather than a sparse overlay. Simpler to
apply, but it duplicates the entire resume — doubling the PII in the document — and it erases the
distinction between what the model wrote and what the candidate changed, which is the distinction
the product's honesty claim rests on. The overlay answers "what did you change?" for free.

### 2. Replace-at-path, not deep merge

Each overlay entry replaces the **whole value** at its path. `experience.0.bullets` stores the
entire bullet array, not a patch against it.

Deep-merging arrays requires stable per-item identity, which resume bullets do not have — they are
strings, they get reordered, they get deleted. Any merge would need synthetic ids in the model's
output purely to serve the editor. Replace-at-path needs nothing: a list the candidate touched is
stored whole, a list they did not is absent entirely.

The paths are constrained by `ResumeFieldPathSchema` (a segment grammar), the container at a path
must already exist, array indices must be in range, and `__proto__`/`constructor`/`prototype` are
rejected outright — but the real guard is that the applied result is parsed by
`ResumeObjectSchema`. A path that would produce an invalid resume cannot be stored.

An **unknown or unresolvable path is skipped, not thrown**. A stored overlay is data at rest that
outlives the code that wrote it; a schema change that retires a field must degrade to a dropped
edit, never to a resume that will not open.

### 3. Immutability is structural, not configured

Every node in the template tree declares:

```ts
Component.craft = {
  rules: {
    canDrag: () => false,
    canDrop: () => false,
    canMoveIn: () => false,
    canMoveOut: () => false,
  },
};
```

That is necessary and not sufficient — it is configuration, and configuration is one API change
away from meaning something else. The load-bearing guarantee is that **there is nothing to
manipulate**:

- No editable node accepts `style`, `className`, `color`, `fontSize`, `width`, or any other
  presentational prop. Its entire prop surface is `path` plus content.
- No node is a Craft.js **canvas** (`<Element canvas>`), so there is no drop target anywhere in
  the tree, with or without rules.
- `connectors.drag` is never called. A node connects with `connect` only, so no drag handle
  exists to grab.
- All typography, spacing, rules and page geometry live in the template's own stylesheet, keyed
  off the template's root class. A node renders semantic elements; the template decides how they
  look.
- There is no settings panel, no toolbox, and no `<Editor>` `onNodesChange` handler that could
  write layout.

A test asserts the first three properties across every registered node, so adding a node that
forgets them fails the suite rather than shipping a movable section.

### 4. Selection reveals affordances without moving anything

The requirement that clicking into a list must not shift the layout is a box-model requirement,
not a styling preference: if selecting a bullet nudges it 2px, the on-screen document stops being
the printed one.

So, in a bullet list:

- Unselected, each `<li>` renders its text in a `<span>` — semantic, selectable, copyable, and
  exactly what prints.
- Selected, the same `<li>` renders a **borderless auto-growing `<textarea>`** in the same box:
  `border: 0`, `padding: 0`, `background: transparent`, `resize: none`, `font: inherit`,
  `line-height: inherit`, and a height set to its own `scrollHeight`. Identical metrics in, identical
  box out.
- The add/remove controls are absolutely positioned in the page's right margin — the one region
  the document does not use — so they occupy no flow space at all.

_Deviation from the brief, stated plainly:_ the requirement asked for `<input type="text">`. An
`<input>` cannot wrap, and the reference document has bullets that run to two and three lines; an
`<input>` would silently truncate them to one scrolling line, which fails the same
"pixel-perfect, no layout shift" requirement it was meant to serve. The auto-grown `<textarea>` is
the same affordance for the wrapping case. Single-line fields (name, headline, company, dates)
do use `<input type="text">`, where it is correct.

### 5. Bullets are the one editable list length

`props.items.push(...)` / `.splice(...)` happen inside Craft.js's `setProp`, whose callback
receives an **Immer draft** — so the mutating call the brief asks for is also the correct React
idiom here, not a violation of it. Outside `setProp`, nothing mutates props.

Removing the last bullet is refused: an experience entry with zero bullets is a resume defect the
template cannot render meaningfully, and an empty `<ul>` collapses the entry's spacing. The
control is disabled with an explanation rather than hidden, so the rule is discoverable.

Adding a job, a degree or a skill group is **not** editable. A bullet rewords work the resume
already claims; a new job is a new claim about the candidate's history, and this product does not
let text be typed into a claim without the grounding path that produced the rest of the document.
Structural additions belong to a re-run, where the writer can ground them.

### 6. The editor makes no model call

There is no "improve this bullet" affordance, and there will not be one in this change. The moment
the editor can reach a model it acquires a per-interaction cost profile in the surface with the
highest interaction rate in the product, and it becomes an ungrounded-text path — a model writing
resume prose with no interview behind it, which is the exact failure the pipeline exists to
prevent. It would also require metering, which would make this a billable endpoint and pull it
under the #8 gate.

The candidate's own typing needs no grounding: they are the source.

### 7. Paper is not a theme

The design system is light-default and dark-capable, and the document opts out. `.tpl-page` and
everything inside it declare literal paper values — white background, near-black ink, grey rules —
not `var(--color-surface)`. In dark mode the app chrome around the page is dark and the page is
white, the way a document viewer behaves.

This is not a token violation; it is the correct application of the token layer. A token describes
_the product's surfaces_. The resume is not a surface of the product — it is the artifact the
product makes, and it will be printed on white paper and read in an ATS that has no theme.

### 8. Print is the export, for now

The template carries `@page { size: Letter; margin: 0 }` with the document's own margins inside
the page box, `print-color-adjust: exact`, `break-inside: avoid` on experience entries, and a
print rule that hides every editor affordance. `window.onbeforeprint` clears the Craft.js selection
so no `<textarea>` is in the tree when the page is painted — which is why the span↔textarea swap in
Decision 4 is a swap rather than a permanently-mounted textarea.

The result is a real text layer at real page geometry from the browser's own Save-as-PDF. It is
not a substitute for #30: pagination is the browser's, so a page break can land somewhere a server
renderer would have avoided. The gap is stated in the UI, not hidden.

### 9. `template_export` gates the print action, and nothing else

The catalog grants `template_export` on Starter and Pro and on nothing else. This change reads it
— but only where its own name applies. Choosing a template and editing the document are free;
**exporting** (the print/download action) is the entitlement.

Gating the editor itself would be a different pricing decision than the one `plans.ts` recorded,
made silently in a renderer. Gating nothing would leave a paid entitlement unread for a second
change running. Gating the export is the reading that matches the word.

The enforcement is client-side, because the action is client-side — there is no server render to
authorize. That is honest about what it is: a product boundary, not a security boundary. When #30
adds a server render, the same entitlement is checked where it can be enforced.

`plans.spec.ts`'s `UNIMPLEMENTED` list loses `template_export`, and Starter and Pro each gain one
inclusion line naming what they now actually get. The marketing pricing grid is generated from the
catalog at build time, so it follows without being edited.

### 10. The editor's state lives in exactly one place

Craft.js owns the canvas state; React state does not shadow it. The route holds three things
around it — the fetched `RunView` (server state), the selected `template_id` (URL-addressable via
`?template=`, so a chosen template is shareable and survives reload), and a save status
(`idle | dirty | saving | saved | error`).

`dirty` is set from Craft.js's `onNodesChange`; it is the only thing that handler does. Save is
explicit — a button, plus a `beforeunload` guard while dirty — rather than a debounced autosave,
because an autosave that silently overwrites the model's presentation is the kind of thing a
candidate discovers after they have already sent the resume.

Switching templates re-mounts `<Editor>` under a `key` of `${runId}:${templateId}`, re-projecting
the resume and its current edits through the new renderer. Unsaved edits are collected into the
overlay before the swap, so a switch never loses typing.

## Risks / Trade-offs

| Risk                                                                             | Mitigation                                                                                                                                                    |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Craft.js rule semantics change in a future version and the lock weakens silently | Immutability is structural (Decision 3), and a test asserts no node exposes a style prop, no node is a canvas, and every node declares all four rules `false` |
| The overlay's paths drift from `ResumeObject` as the schema evolves              | Paths are validated by a grammar and the applied result is re-parsed by `ResumeObjectSchema`; an unresolvable path is skipped, not thrown                     |
| Print pagination differs across browsers                                         | Page geometry and `break-inside` are pinned; the residual difference is stated to the candidate and is the reason #30 exists                                  |
| A candidate edits the document into something ungrounded                         | They are editing their own resume — the grounding constraint binds the model, not the person. The model's output is preserved unmodified beside the overlay   |
| An edited resume diverges from the plain-text copy-out                           | The copy-out (`resumeText.ts`) serializes the **presented** resume, so both read the same applied object                                                      |

## Migration Plan

None required. `RunRecord.presentation` and `RunView.presentation` are optional additions: every
existing Firestore document parses unchanged and opens in the designer with an empty overlay and
the default template. No backfill, no index, no collection.

## Open Questions

None blocking. Two are deferred by construction: which template joins the catalog second (a data
question, answerable without touching the editor), and whether the presentation overlay should
eventually carry per-section visibility toggles (a scope question for after a second template
exists to disagree with the first about what a section is).
