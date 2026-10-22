## Context

Three requirements arrived together, and they turn out to be one problem:

1. A candidate should be able to remove a section and add one the writer had no
   field for.
2. The editor should be extractable as a standalone library, which means it
   cannot know what a resume is.
3. A saved document must render identically on the server, forever.

All three are blocked by the same fact: **the document's structure is not data.**
It is JSX in two template files, where a section is a hard-coded `<h2>` and a
field's address is its array index. You cannot remove what has no identity, you
cannot render generically what is hard-coded, and you cannot reproduce what has
no version.

The constraints are unusually tight, and they come from the product rather than
from taste:

- The knowledge base's `standard-headings` rule states that ATS software segments
  a resume by recognised headings and that creative labels break segmentation.
  Every template's card claims ATS safety. So "add any section you like, call it
  anything" would make the product's central advertised guarantee false.
- The overlay must stay **template-independent**, or switching templates loses
  work (`template-editing`, #29).
- The stored shape must stay a description of the document, never of the editor
  (#29, and `pdf-export`'s purity requirement).
- No model call, in any of it.

## Goals / Non-Goals

**Goals:**

- Sections are data: removable, orderable, addable, and stored.
- An edit survives reordering, insertion and deletion of anything around it.
- A template renders a composition it did not hard-code.
- A saved document renders as its owner last saw it, indefinitely.
- The editor layer holds no knowledge of resumes.

**Non-Goals:**

- Arbitrary layout, colour, or positioning. The template still owns appearance.
- AI-generated section content.
- Editing employment history structurally (adding or deleting a job).
- A general-purpose page builder. This is a document with a fixed vocabulary.

## Decisions

### 1. Stable ids, minted by the server

Entries gain an `id`. The decision that matters is **who mints it**:

- _The model_ — rejected. It costs tokens on every run, adds a field the writer
  can get wrong, and invites a repair loop for a value carrying no meaning. #11
  is the record of what an unenforceable constraint in a schema costs.
- _Derived from content_ (hash of company + title + start) — rejected. Editing
  the company name changes the id and orphans every edit under it, which is the
  exact failure this decision exists to prevent.
- _Minted by the server when the writer's output is persisted_ — chosen. Free,
  invisible to the model, stable for the life of the document, and assignable to
  historical runs by a pure function.

The field is optional in the schema and assigned on persistence, so the writer's
contract does not move and `domain-model`'s grounding requirements are untouched.

### 2. Paths become identity-addressed, with a migration

`experience.0.title` becomes `experience.<id>.title`. Resolution moves into one
pure function in `libs/core` that both the overlay and the renderer use.

Migration is v1 → v2, on read: a positional path is resolved against the entry at
that index **as the document stood when it was written**, which is exactly what
the stored document is, and rewritten to that entry's id. It is pure, unit-tested
against real v1 shapes, and runs before anything is rendered. A v1 presentation
that is never re-saved keeps migrating on every read and never breaks; a save
writes v2.

This is a genuine breaking change to stored data, and it is why it lands **before**
the section feature rather than alongside it: a positional overlay under a
reorderable document is a silent data-corruption bug, and there is no version of
this feature that is safe without it.

### 3. Composition lives in the presentation, not in the resume

The presentation gains `sections`: an ordered list, each entry either a reference
to a domain section (`summary`, `skills`, `experience`, `education`,
`certifications`) or a custom section carrying its own id, type, heading and
blocks.

It belongs in the presentation, not in `ResumeObject`, for the reason the overlay
does: `ResumeObject` is the **grounding record** — what the model wrote from the
resume and the answers. Composition is what the candidate chose to show. Mixing
them would put candidate-authored content into the artifact the product's honesty
claim rests on.

Absent composition means the template's default order, so every existing document
is unchanged and the field is genuinely optional.

_Removal is omission, not deletion._ A removed section is absent from the
composition; the resume still holds its content. Re-adding it restores it intact,
and a template switch cannot lose it. Deleting the underlying data would make
"remove Skills" an irreversible act on the grounding record.

### 4. Templates declare a vocabulary instead of a layout

Each template exports a **block vocabulary** — `SectionHeading`, `EntryRow`,
`BulletList`, `InlineList`, `Paragraph` — and a default composition. The renderer
walks the composition and draws each section through the vocabulary. A Projects
section is `SectionHeading` + repeated `EntryRow` + `BulletList`, so it comes out
in Harvard's rules-and-hanging-indents or Executive's small-caps-over-hairlines
without either template knowing the word "Projects".

This is the change's largest refactor and its load-bearing idea: it is what makes
added sections possible, what lets the editor stop knowing about resumes, and
what keeps one template's ATS guarantees honest — a vocabulary can be held to
them by test, an arbitrary block cannot.

_Alternative — a `CustomSection` component per template._ Every template would
need editing for every new section type, and a template author could give
Projects a layout its ATS card does not cover.

### 5. Addable sections are a catalog derived from the knowledge base

`ADDABLE_SECTIONS` in `libs/core` is data, the way `PLANS` and `TEMPLATES` are:
id, ATS-recognised heading, the vocabulary shape it composes, and the placeholder
text for each field. It is derived from the `standard-headings` rule rather than
typed independently, so the catalog cannot drift from the advice the product
gives.

A custom heading is allowed — a resume is the candidate's — but the control
states plainly that a non-standard heading reduces ATS segmentation. Refusing it
outright would be the product overriding its owner; hiding the cost would be the
product lying. Saying it is the honest third option, and it is what the knowledge
base is _for_.

### 6. Placeholders are guidance, never values

A new section renders with placeholder text describing what belongs in each
field. The rule that keeps this from becoming a defect: **a placeholder is not a
value.** It is not stored, not in the overlay, not exported, not extractable, and
a field showing one is empty. An export whose custom section is entirely
placeholders **omits that section and tells the candidate why**.

Without that rule, the first support ticket is a resume sent to an employer
reading "Describe the project and your role in it."

The editor already has this concept — `EditableText` takes `placeholder` and
marks `data-empty` — so this is an existing pattern extended to sections, not a
new one.

### 7. The presentation is versioned, which closes the font gap

The presentation records `schema_version` (the shape) and `render_version` (the
rendering behaviour it was authored against). Rendering reads `render_version`
and honours it.

This is the answer to the gap `resume-pdf-export` left open: shipping the fonts
no longer reflows saved documents, because a document authored at render version
1 keeps rendering at version 1 until its owner opens it and saves. Migrating is
then a visible, owner-initiated act with the change shown in the editor, rather
than a silent overnight reflow of everybody's resume.

_Alternative — reflow everything and announce it._ Defensible only while the
saved corpus is small, and it stops being defensible on a date nobody notices
passing.

### 8. Extraction as a library is enforced by boundaries, not by a plugin API

The editor becomes `libs/doc-editor`, holding the document model, the field
store, selection, pagination, formatting and the vocabulary contract — and
**depending on no product type**. `libs/resume-templates` holds the two templates
and the resume↔document adapter; `apps/web` holds the application.

The discipline is a lint boundary — `scope:editor` may depend on nothing internal
— not a speculative plugin system. Designing a general-purpose extension API
before a second consumer exists is the standard way to build an abstraction that
fits nobody; the honest test of extractability is that the boundary holds under
`nx lint`, and it can be published when it has held for a while.

This is not speculative generality: the library already has **two** consumers —
the browser editor and the server renderer — which is the usual bar for
generalising.

## Risks / Trade-offs

- **A path migration can silently mis-target edits** → It is pure, runs on read
  before render, is unit-tested against real v1 documents, and is verified by a
  property test: for every v1 document, migrating then applying yields the same
  rendered text as applying v1 directly. That equivalence is the acceptance
  criterion.
- **Custom sections could break a template's advertised ATS guarantees** → They
  compose only from the vocabulary each template's guarantees already cover, and
  a non-standard heading is stated as a cost at the moment it is chosen.
- **The vocabulary refactor touches every template** → It ships as a pure
  refactor first: templates re-expressed through the vocabulary, rendering
  byte-identical output, with the existing suite green, before any section
  becomes removable.
- **Versioning can strand documents on old behaviour forever** → Opening a
  document shows that a newer rendering is available and what it changes; saving
  adopts it. Old versions are supported for a stated window, not indefinitely.
- **Placeholders could still reach an employer** → They are structurally
  incapable of being stored; the export omits an all-placeholder section and says
  so. Both are spec'd scenarios, not conventions.
- **This is a large change landing on a working editor** → It is sequenced behind
  the editor rewrite and split so that each step leaves the product working: ids
  and migration, then vocabulary refactor, then composition, then addable
  sections.

## Migration Plan

1. Assign ids on persistence; historical runs get them by pure function on read.
2. Migrate v1 → v2 paths on read; write v2 on save. Both versions readable
   throughout.
3. Templates re-expressed through the vocabulary — no behaviour change, no
   stored-data change.
4. Composition honoured on render, defaulting to the template's own order.
5. Removal, then addition, then the catalog.

Rollback at any step is the previous bundle plus the migration, which is
idempotent and never writes on read.

## Open Questions

- How long old render versions stay supported. A window has to be chosen and
  stated; it is a product decision, not a technical one.
- Whether reordering sections ships with this change or follows it. The data
  model supports it from step 4; the control is the only extra work.
