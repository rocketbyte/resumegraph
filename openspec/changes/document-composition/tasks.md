## 1. Stable identity (`libs/core`, `apps/api`)

- [ ] 1.1 `libs/core` — optional `id` on `ExperienceSchema`, `EducationSchema`, `SkillGroupSchema`.
      Optional so every résumé already stored stays valid; absent from every prompt and every model
      output schema, so it costs nothing and no model can get it wrong.
- [ ] 1.2 `libs/core` — `withEntryIds(resume)`: a pure function assigning ids where absent,
      deterministic for a given input, used both on persistence and on read of historical runs.
- [ ] 1.3 `apps/api` — assign ids when a run's résumé is persisted. After the model has answered;
      no prompt, node or model call is touched.
- [ ] 1.4 Test: a résumé stored before ids validates, gains ids on read, and renders unchanged;
      rewriting an entry's text leaves its id alone.

## 2. Identity-addressed paths + the v1→v2 migration (`libs/core`)

- [ ] 2.1 `libs/core` — path grammar accepts `experience.<id>.title` alongside the positional form,
      resolved by one pure function that the overlay and the renderer both use.
- [ ] 2.2 `libs/core` — `migratePresentation(v1, resume)`: positional paths resolved against the
      résumé as stored and rewritten to ids. Pure, no I/O, no model call.
- [ ] 2.3 `libs/core` — an edit that cannot be carried is **reported**, not dropped; the document
      still renders.
- [ ] 2.4 Property test — the acceptance criterion for the whole migration: for every v1 document,
      `render(migrate(v1))` equals `render(v1)`. Run over generated documents and over real stored
      shapes.
- [ ] 2.5 `apps/api` — migrate on read, write v2 only on save. A read never writes.

## 3. Versioning (`libs/core`, `apps/api`, `apps/web`)

- [ ] 3.1 `libs/core` — `schema_version` and `render_version` on the presentation; both required
      going forward, both defaulted for stored documents that predate them.
- [ ] 3.2 Rendering honours `render_version`, so changing templates or fonts cannot reflow a saved
      document. **This is what closes the font-change gap in `resume-pdf-export`.**
- [ ] 3.3 `apps/web` — when a newer render version exists, say so and what it changes; adopting it
      is an explicit act, never a side effect of opening the document.
- [ ] 3.4 Test: rendering behaviour changes, a document saved before it renders identically, and
      adopting the new version is what changes it.

## 4. Templates express a vocabulary (`libs/resume-templates`)

- [ ] 4.1 Define the vocabulary contract: `SectionHeading`, `EntryRow`, `BulletList`, `InlineList`,
      `Paragraph` — the whole of what a section can be made of.
- [ ] 4.2 Re-express Harvard through it. A **pure refactor**: byte-identical output, existing suite
      green, no stored data touched.
- [ ] 4.3 Re-express Executive through it, including the two-column skills block.
- [ ] 4.4 Each template declares its default composition instead of hard-coding sections in JSX.
- [ ] 4.5 The renderer walks a composition and draws each section through the vocabulary.
- [ ] 4.6 Test: every block in a template's vocabulary satisfies that template's stated ATS
      guarantees — the check that keeps the template card honest.
- [ ] 4.7 Test: adding a section type changes no template file.

## 5. Composition (`libs/core`, `libs/resume-templates`, `apps/web`)

- [ ] 5.1 `libs/core` — `sections` on the presentation: an ordered list of references to résumé
      sections and of added sections. Absent means the template's default order.
- [ ] 5.2 Removal is omission — the résumé keeps its content, so re-adding restores it with its
      edits.
- [ ] 5.3 `apps/web` — remove sits on the section it removes, behind a quiet control revealed on
      hover or focus. One **"+ Add section"** control at the end of the document opens a menu
      listing **removed sections first, to restore**, then the catalog to add — so removal is
      visibly reversible in the same gesture that adds, and nobody has to remember what they cut.
- [ ] 5.3a `apps/web` — section controls are chrome: absent from print, and appearing changes no
      element's position or size.
- [ ] 5.4 Composition changes participate in the existing dirty/save rule like any text edit.
- [ ] 5.5 Test: remove → save → reload → re-add restores content and edits; composition survives a
      template switch.

## 6. Addable sections + placeholders (`libs/core`, `apps/web`)

- [ ] 6.1 `libs/core` — `ADDABLE_SECTIONS`, data the way `PLANS` and `TEMPLATES` are: id, ATS
      heading, vocabulary shape, and per-field placeholder text. **Derived from** the knowledge
      base's `standard-headings` rule, not typed beside it.
- [ ] 6.2 Test: every recommended heading is one the rule names; the catalog cannot drift.
- [ ] 6.3 `apps/web` — the add-section control; a custom heading is accepted and its ATS cost is
      stated in the knowledge base's own words.
- [ ] 6.4 Placeholders are **not values**: never stored, never in the overlay, never exported,
      never extractable; a field showing one is empty. Rendered dimmed and italic, never in the
      document's ink, so guidance cannot be mistaken for something the product wrote.
- [ ] 6.5 An unfinished section is marked **in the editor**, and the export control says "1 section
      is empty and won't be included" **before** the file is produced — not after the download, when
      the candidate has already decided they are done.
- [ ] 6.6 Test: add a section, save without typing → nothing stored; export → no placeholder text
      anywhere in the file; one field filled → the section exports with the rest empty.

## 7. Verification

- [ ] 7.1 `openspec validate document-composition --strict` passes.
- [ ] 7.2 `pnpm nx affected -t lint typecheck test build` passes; `format:check`, `sync:check` clean.
- [ ] 7.3 The migration run against a copy of real stored presentations, with the render-equivalence
      property asserted on every one.
- [ ] 7.4 In a browser, on both templates: remove Skills, add Projects, fill one field, switch
      template, save, reload, export — and confirm the section is drawn in each template's own
      pattern with no placeholder text in the file.
