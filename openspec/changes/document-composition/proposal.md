# document-composition

## Why

A candidate cannot remove a section they do not want, and cannot add one the
writer had no field for. A developer with no projects still gets a Projects-less
résumé and a Skills section they would rather cut; a consultant with three
publications has nowhere to put them. Both are ordinary résumé edits, and the
product treats them as impossible.

They are impossible because **a section is not a thing in this system**. Which
sections exist, in what order, and under what heading are hard-coded in each
template's JSX — `HarvardDocument` renders `<h2>Professional Summary</h2>` inline.
There is no section object to hide, no list to reorder, and no shape a new one
could take.

Two defects have to be fixed in the same change, because this feature is what
makes them dangerous:

- **The overlay addresses fields by position.** `experience.0.title` names the
  _first_ entry, not a specific job. Today the spec forbids adding, removing or
  reordering an entry, so position is stable and the design holds. Sections that
  can be removed and reordered ends that guarantee: every stored overlay would
  silently re-target to different content, with no error — the wrong text on
  somebody's résumé, discovered by them.
- **Nothing stored records what version rendered it.** A change to a template, to
  the fonts, or to the composition rules re-renders every saved document under
  new behaviour. That is how a saved one-page résumé becomes a page and a bit
  without its owner touching it.

## What Changes

- **A section becomes a first-class part of the stored presentation.** The
  presentation gains an ordered **composition**: which sections the document
  contains and in what order. A section the candidate removes is absent from it;
  the template is untouched, and the same résumé in another template still has
  every section available to re-add.

- **Entries carry stable identifiers, and the overlay addresses them.** Ids are
  minted **by the server**, never by the model — no prompt changes, no token
  cost, no fabrication surface — when the writer's output is persisted. Overlay
  paths become id-addressed, so an edit survives reordering, insertion and
  deletion. These ids **replace the slot references** `document-collections` (#57)
  introduces (`{ base: n } | { ref }` becomes `{ id }`), which is a strict
  simplification: the resolution rule loses its degradation branch for a stale
  base index and nothing else moves.

- **A candidate can add a section from a curated catalog.** Projects,
  Certifications, Publications, Volunteering, Awards, Languages — each with the
  **ATS-recognised heading** the knowledge base's `standard-headings` rule
  requires, and each declaring the block shape it uses. A custom heading is
  permitted but is shown as reducing ATS segmentation, because that is what the
  knowledge base says and the product does not advertise guarantees it is
  breaking.

- **A new section renders in the template's own pattern.** Templates stop
  hard-coding their sections and instead declare a **block vocabulary** — section
  heading, entry row, bullet list, inline list, paragraph — which the default
  composition and any added section both compose from. A Projects section in
  Executive looks like Executive; in Harvard it looks like Harvard. No template
  learns what "Projects" is.

- **A new section arrives with guidance, not with content.** Its fields carry
  **placeholder text describing what belongs there**. A placeholder is never a
  value: it is not stored, not included in the overlay, not exported, and not
  extractable as text. An export of a section whose placeholders were never
  replaced omits it and says so, rather than shipping "Describe the project here"
  to an employer. **Introduced by `document-collections` (#57) for entries**, which
  needed it first; this change extends the same mechanism to sections with a
  `MODIFIED` delta rather than restating it.

- **The presentation is versioned.** It records the schema version it was written
  at and the render version it was authored against, so a saved document keeps
  rendering as its owner last saw it and a renderer change is a deliberate,
  visible migration rather than a silent reflow. **This closes the font-change
  gap** identified in `resume-pdf-export`.

- **BREAKING (stored data, migrated):** presentation schema v1 (positional paths,
  no composition, no version) is migrated to v2 on read. v1 documents keep
  rendering identically; the migration is pure, tested against real v1 shapes,
  and never runs a model.

## Capabilities

### New Capabilities

- `document-composition`: what a rendered document _contains_ — the ordered
  section list, section removal, the catalog of addable sections, placeholder
  semantics, stable entry identity, and the versioning that makes a stored
  document reproducible.

### Modified Capabilities

- `domain-model`: résumé entries gain a server-assigned stable identifier.
  The writer's contract is unchanged — the model neither produces nor sees it.
- `template-editing`: the editor gains section removal and section addition, and
  the overlay addresses fields by identity rather than by position.
- `template-rendering`: a template declares a block vocabulary and renders a
  composition, instead of hard-coding which sections exist.
- `resume-knowledge-base`: the `standard-headings` rule becomes **data the
  product enforces** — the addable-section catalog is derived from it — rather
  than advice the UI could contradict.

## Impact

- **Code**: `libs/core` (`resume.ts` entry ids; `template.ts` composition schema,
  section catalog, versioning, path resolution); every template document; the
  editor's node layer; `apps/api`'s run persistence (id assignment) and the
  presentation endpoint (v1→v2 migration on read).
- **Migration**: pure function, v1 → v2, applied on read and re-written on next
  save. No backfill job, no downtime, and a v1 document that is never re-saved
  keeps working indefinitely.
- **LLM cost**: **zero change.** No prompt, node, model call, or model-output
  field is touched. Ids are assigned after the model has answered; sections are
  composed from what it already produced or from what the candidate types.
- **PII**: custom section content is **candidate-authored personal data** and
  lives in the presentation on the run document — the same owner scope,
  retention and deletion as the overlay it sits beside (`pii-retention-deletion`
  needs no new target). It is never fed back into a prompt, never treated as
  grounding, and never presented as something the product wrote. Placeholder text
  is not personal data because it is never a value.

## Non-goals

- **No arbitrary layout.** A section can be added, removed and reordered. It
  cannot be given a column, a colour, a width, or a position on the page — the
  template still owns how anything looks, exactly as `template-editing` requires.
- **No AI-written sections.** A section the candidate adds is theirs to write.
  Generating its content would be inventing experience, which is the one thing
  this product does not do.
- **No structural editing of grounded entries.** Superseded: `editor-structural-authoring`
  (#56) admitted appending an entry, and `document-collections` (#57) owns adding,
  hiding and reordering entries within a section. This change orders and adds and
  removes **sections**; it does not touch entries, and the two operate on different
  lists.
- **No template redesign.** Templates gain a vocabulary; none of them changes
  what it currently draws.
