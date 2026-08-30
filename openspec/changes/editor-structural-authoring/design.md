# editor-structural-authoring — design

## Decision 1: the overlay gains operations, it is not replaced

`ResumeEdits` is today a sorted list of `{path, value}`. The obvious move — a general JSON-patch
overlay — is rejected. Patch is a language for arbitrary document surgery, and the whole reason the
overlay is legible at rest is that it can only say "this field reads differently now". A stored
document must survive schema drift, and an overlay that can express `remove /experience/0` is one
whose meaning depends on the base it was written against far more sharply than a replacement does.

Instead the overlay becomes a discriminated union:

- `{ kind: 'set', path, value }` — the existing edit, unchanged in shape and meaning.
- `{ kind: 'append', section, entry, author: 'candidate' }` — a new entry in a listed section.
- `{ kind: 'drop', ref }` — removal of an entry **this overlay added**, addressed by the append's
  own id rather than by index, so removal cannot be reinterpreted against a shifted base.
- `{ kind: 'section', ref, heading, entries, author: 'candidate' }` — a custom section.

`kind` is defaulted to `'set'` on read, so every overlay written before this change parses as the
list of replacements it already was. That is what makes this additive rather than a migration.

**Why `ref` and not an index.** An index into `experience` means something different the moment the
writer re-runs and produces a different number of roles. A candidate's own additions are identified
by an id minted when they are created, so "the thing I added" survives the base changing underneath
it. Appends are applied after the base entries, in overlay order.

## Decision 2: authorship is on the data, not inferred from the shape

Every structural addition carries `author: 'candidate'`. It would be possible to infer this — the
writer never emits appends, so any append is candidate-authored — and that inference is exactly the
kind of fact that is true until it is not. The attribution surface, the audit that derives the match
score, and `answer-attribution` all read this record; a marker they can read directly cannot drift
from a rule they would each have to re-derive.

The value is an enum with one member today. That is deliberate: it makes the field's purpose legible
and leaves room for a future author without a schema break.

**What this preserves.** The product's claim is "the writer never states what it cannot ground". A
candidate-authored section does not touch that claim, because the writer did not write it and the
record says so. An _unmarked_ section would break it, by making the two indistinguishable.

## Decision 3: custom sections live in `ResumeObject`, not only in the overlay

A custom section could live purely in the overlay, leaving `ResumeObject` untouched. Rejected: the
overlay is a diff, and every consumer that renders a résumé — the four templates, the plain-text
export, the preview, the cover-letter grounding — takes a `ResumeObject`. Keeping custom sections
out of it would mean each of those consumers learning to merge a diff, which is precisely the
coupling `applyPresentation` exists to prevent.

So `applyPresentation` resolves the overlay into a `ResumeObject` that carries the custom sections,
and everything downstream keeps taking one object. The field is `custom_sections`, optional with an
empty default, so the schema change is backward-compatible by construction and no stored résumé is
rewritten.

**The pipeline's output schema does not gain this field.** The writer has no way to emit a custom
section, which keeps "the model invented a section" from being expressible at all.

## Decision 4: the editor stays locked; authoring is a rail action, not a canvas

The three new affordances are **controls in the existing rail**, not drag-and-drop. No node becomes
a canvas, no node gains a drag connector, and `LOCKED_RULES` is unchanged on every node including
the new ones. `nodes.spec.tsx`'s three structural assertions — no presentational prop, no canvas, no
drag handle — keep passing without amendment, and the change adds a fourth: that the nodes a
candidate can author are locked on exactly the same terms as the ones the writer produced.

This is the crux of "leverage Craft.js without becoming a page builder". Craft gives us in-place
editing, a node tree, and a selection model, all of which this change uses. Its drag-and-drop layer
is the part that would let a candidate produce a document the templates cannot render, and it stays
switched off.

**Adding an entry does not open a free-form box.** An appended experience entry is the same shape as
a writer-produced one — role, employer, dates, bullets — rendered by the same node types with the
same locked rules. The candidate fills fields; they do not compose a layout.

## Decision 5: links are a field-level `href`, validated in the domain

The alternative — rich text with inline anchors — is a different data model: it replaces
`value: string` with a span tree, and every consumer that reads a field as a string (the text
export, the ATS-safe copy, the cover-letter grounding, the score's keyword surface) would have to
learn to flatten it. That is a larger change than this one and buys a capability nobody asked for
yet, so a field carries at most one link.

Validation lives in `libs/core` as a domain rule, not in the React component:

- scheme must be `http` or `https`, checked after parsing rather than by string prefix, so
  `java\nscript:` and percent-encoded variants cannot slip through a `startsWith`;
- a value that fails is **refused at the edge, not silently dropped**, so a candidate who pastes
  something unusable is told rather than left with a word that looks linked and is not.

`rel="noopener noreferrer"` is set on every rendered anchor. The document is exported to HTML and
PDF and reopened in contexts we do not control, and the cost of the attribute is zero.

**Why print-to-PDF is sufficient.** The export path is `window.print()`. Chromium and WebKit both
emit `Link` annotations for `<a href>` with an absolute URL when printing to PDF, so a rendered
anchor is clickable in the exported file with no PDF library and no second rendering path. This is
asserted as a requirement of the rendering, and the manual verification is listed in tasks —
browser print behaviour is exactly the kind of claim that should not be taken on trust.

## Decision 6: what removal may touch

The candidate may `drop` only entries carrying their own `ref` — that is, only things this overlay
added. Writer-produced entries stay.

This is not paternalism about the document; it is about what the rest of the system believes. The
match score, the requirement audit, and `still_missing[]` are all derived against the résumé the
writer produced. A candidate who deletes a grounded role leaves a document whose score describes a
document that no longer exists. Editing the role's text already lets them correct it; emptying it is
the existing `set` path. Removing it structurally is the operation that breaks the derivation, and
it is the one refused.

The refusal is visible and explained, matching the existing rule for the last bullet.

## Risks

- **The overlay's union widens the surface a stored document can express.** Mitigated by keeping
  `set` byte-identical, defaulting `kind`, and validating the whole overlay in one place with a
  fallback to the writer's résumé — `presentedResume` already renders the base rather than failing
  when an overlay will not apply, and that path now covers a wider set of malformed inputs.

- **Four templates must render an unbounded number of custom sections.** Mitigated by giving custom
  sections one shape (heading + entries) rather than a layout, so a template renders them with the
  section machinery it already has.

- **Print-to-PDF link support is a browser behaviour, not a spec we control.** Mitigated by
  asserting the anchor is in the DOM (which we do control) and verifying the annotation manually in
  both engines before the change is applied.
