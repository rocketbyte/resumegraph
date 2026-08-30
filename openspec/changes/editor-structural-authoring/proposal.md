# editor-structural-authoring

## Why

The editor can correct the résumé it was given and cannot complete it.

`resume-template-editor` (#29) locked the document on purpose: the overlay is a list of
`{path, value}` pairs, `presentationEdits` discards any path that is not already a field of the
writer's `ResumeObject`, and `template-editing` states the rule in product terms — the candidate
"SHALL NOT be able to add or remove a job, a school, a skill group, or a section: those are claims
about their history, which the product grounds through the interview rather than through free
typing." Every editable node answers `false` to all four Craft.js movement predicates, no node is a
canvas, and `connectors.drag` is never called.

That rule was written to stop the **product** inventing history, and it is worth keeping for the
product. Applied to the candidate it says something different and wrong: that a person may not state
a true fact about their own life because the pipeline did not ask about it. The interview is
bounded — it asks about the gaps between one résumé and one posting — so anything outside that
frame has no route onto the page at all. A candidate whose extraction missed a role, or who wants
the volunteering section their old résumé had, is told the document is finished when it is not.

The second gap is smaller and entirely mechanical. `ResumeObject.links` has carried
`{label, url}` since the schema was written, PDF export is `window.print()`, and browsers emit real
clickable annotations for `<a href>` when printing to PDF. The product already holds the URLs and
already exports through the one pipeline that would honour them, and every template renders them as
dead text. A candidate who writes "GitHub" on their résumé gets a word, not a link, in the file they
send to an employer.

## What Changes

- **The overlay learns to add.** `ResumeEdits` is extended from replacement-only to carry
  **structural operations** alongside the existing path/value pairs: append an entry to a listed
  section, remove one, and declare a **custom section** the schema has no concept of. The existing
  `{path, value}` shape is untouched and keeps its meaning, so every stored document continues to
  apply exactly as it does today.

- **Candidate-authored content is marked as such, permanently.** Every structural addition carries
  an authorship marker recording that it came from the candidate rather than from the writer. This
  is what preserves the product's actual claim: the guarantee was never "the résumé contains only
  what the interview grounded", it was "the product never wrote a thing it could not ground". A
  section the candidate typed themselves does not weaken that claim — an unmarked one does, because
  it makes writer output and free text indistinguishable to every later reader, including the
  attribution surface and the audit that derives the match score.

- **Custom sections become a first-class part of the résumé.** `ResumeObject` gains an optional
  `custom_sections` array — a heading plus entries — defaulted empty, so every résumé written before
  this change parses unchanged and no migration runs. Templates render them after the sections they
  know, in declaration order.

- **The editor gains exactly three structural affordances**, and no more: add an entry to a section,
  remove an entry the candidate added, and add a custom section. It gains **no component palette, no
  drag handles, no drop targets, no reordering, and no style controls** — the locked-node
  guarantees of #29 survive intact and their structural tests keep passing. Craft.js is used as the
  editing surface it already is; it is not turned into the page builder it ships as.

- **Removal is asymmetric on purpose.** The candidate may remove what the candidate added. They may
  not remove what the writer produced, because a document that can silently lose a grounded role is
  a document whose score and audit stop describing it.

- **Text can carry a link.** An editable text field accepts an optional `href`, validated in the
  domain layer to `http`/`https` only, rendered as an `<a>` in the document and therefore as a
  clickable annotation in the printed PDF. The scheme allowlist is a security boundary, not
  formatting: `javascript:` and `data:` URLs in a document that is exported, shared, and reopened
  are a script-injection vector, and the check belongs in `libs/core` where every surface gets it.

- **`href` is admitted to the bounded-prop allowlist as content, not presentation.** #29's rule is
  "no arbitrary presentation" — no style, class, colour, or dimension. A URL is none of those; it is
  a fact about where a word points, of the same kind as the `links` array the schema already
  carries. `FORBIDDEN_NODE_PROPS` is unchanged and `BOUNDED_NODE_PROPS` gains `href` with a
  validated domain type, so the lock test still fails on a free-string formatting prop.

## Impact

- **Capabilities.** `domain-model` (MODIFIED — `ResumeObject.custom_sections`, the structural edit
  operations, authorship, `href` validation), `template-editing` (MODIFIED — the "no adding
  sections" requirement is replaced by a bounded authoring requirement; the locked-node requirements
  are unchanged), `template-rendering` (MODIFIED — custom sections and anchors in all four
  templates, and in the plain-text export).

- **Adapters and ports.** None. No port changes, no new adapter, no provider touched. The overlay
  travels the same `RunStore` path it does today.

- **LLM spend.** Zero. Nothing here calls a model; the pipeline is not entered.

- **PII.** Custom sections and candidate-authored entries are résumé content and therefore personal
  data of the densest kind. They live inside the presentation overlay already covered by
  `pii-retention-deletion` (#28) and are deleted with the run that owns them — no new collection, no
  new retention path, and no new identifier. Link URLs are candidate-supplied and stored verbatim;
  they are content, never fetched by the product, and never resolved server-side.

- **Not in scope.** Inline links inside a sentence (this attaches a link to a field, not to a span,
  and rich text is a different data model); reordering sections; and any route by which the
  **writer** could emit a custom section — the pipeline's output schema is unchanged, so custom
  sections exist only where a candidate put them.
