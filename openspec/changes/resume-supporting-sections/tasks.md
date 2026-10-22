## 1. The domain (`libs/core`)

- [x] 1.1 `libs/core` — `resume.ts`: `DescribedEntrySchema` (`{ title, description }`, the
      description a single string), and `achievements`, `courses`, `passions` on
      `ResumeObjectSchema`, each `.default([])`. Field descriptions state the shape the
      references draw — a title over a paragraph, never bullets.
- [x] 1.2 `libs/core` — `resume.ts`: `LANGUAGE_LEVELS` (`native`, `fluent`, `advanced`,
      `intermediate`, `beginner`), `LanguageLevelSchema`, `LanguageSchema`
      (`{ name, level }`), and `languages` on `ResumeObjectSchema`, `.default([])`. The
      comment records that the enum has five values because the meter has five steps.
- [x] 1.3 `libs/core` — `asResumeObject` widens a writer resume with all five empty arrays
      rather than one, and its `Omit<>` names all five so a missed field is a type error.
- [x] 1.4 `libs/core` — `template.ts`: `RESUME_SECTIONS` gains `achievements`, `courses`,
      `passions`, `languages`. Its comment is updated to say these are sections the object
      has, not the start of a composition model.
- [x] 1.5 `libs/core` — `tailoring.ts`: `TailoredResumeSchema.resume_object` omits the four
      alongside `custom_sections`.
- [x] 1.6 `libs/core` — tests: a resume with none of the four parses and yields four empty
      arrays; an achievement whose `description` is an array is rejected; a language whose
      `level` is `"C1"` is rejected; the JSON Schema derived from `TailoredResume` declares
      none of the four properties and is **byte-identical to the one before this change**,
      which is what makes the zero-token claim a test rather than an assertion.

## 2. The shared kit (`libs/resume-templates`)

- [x] 2.1 `libs/resume-templates` — `kit/DescribedEntries.tsx`: the collection, the entries,
      the editable title and description, and the add/move/remove chrome for the three prose
      sections. Takes the section id, the field path and the template's classes; decides no
      behaviour of its own. Placeholders added to `PLACEHOLDERS`.
- [x] 2.2 `libs/resume-templates` — `kit/LanguageList.tsx`: the name, the **level word**, and
      the five-step meter. The meter is `aria-hidden`; the word is the accessible content and
      is always printed.
- [x] 2.3 `libs/resume-templates` — `kit/described.css` and `kit/language.css`: the shapes,
      driven by variables a template sets. The kit decides the shape, the template its colour
      and rhythm — as `keywords.css` already does.
- [x] 2.4 `libs/resume-templates` — tests for both: an empty section renders while authoring
      and not while reading; a level renders its word; the meter has no accessible name.

## 3. Retiring the languages-from-skills workaround (`libs/resume-templates`)

- [x] 3.1 `libs/resume-templates` — all seventeen documents: delete
      `resume.skills.filter(isLanguages)`, the `isLanguages(item) ? null : …` guard inside
      each skills collection, and the `resume.skills.length > languages.length` arithmetic.
      A skills group named "Languages" becomes an ordinary skills group again.
- [x] 3.2 `libs/resume-templates` — delete `templates/skills.ts`. Assert no caller remains.
- [x] 3.3 `libs/resume-templates` — each template's Languages block becomes a real
      `DocumentSection` reading `resume.languages`, so it carries the gap and the rail every
      other section has.
- [x] 3.4 `libs/resume-templates` — test: a resume with a `"Languages"` skills group renders
      that group among the skills and renders no language from it.

## 4. The four sections, per template (`libs/resume-templates`)

Each task is one template: its four placements per `design.md` decision 5, its stylesheet,
and its own `*.spec.tsx` asserting the placement and that an empty section is offered while
authoring and omitted while reading.

- [x] 4.1 One column, reference-backed: `classic`, `ivy`, `timeline`.
- [x] 4.2 Rail-plus-main, reference-backed: `modern`, `compact`, `contemporary`.
- [x] 4.3 Rail-plus-main, reference-backed: `creative`, `double-column`,
      `double-column-logos`.
- [x] 4.4 Rail-plus-main, reference-backed: `elegant`, `elegant-logos`, `polished`,
      `stylish`.
- [x] 4.5 No reference — placement inherited per decision 5, asserted by each template's own
      spec: `harvard` (from `classic`), `executive`, `meridian`, `cobalt` (from `elegant`).
- [x] 4.6 `libs/resume-templates` — the templates whose references glyph each achievement
      draw **one repeated mark** in the template's accent, the way each already draws its
      bullet. No per-entry icon.

## 5. Holding it in place (`libs/resume-templates`)

- [x] 5.1 `libs/resume-templates` — `templates/conformance.spec.tsx`: every template in
      `TEMPLATE_RENDERERS` renders all **nine** section headings when authoring. This is what
      stops the four regressing one template at a time.
- [x] 5.2 `libs/resume-templates` — conformance: no template renders an achievement, a course
      or a passion as a bullet list.
- [x] 5.3 `libs/resume-templates` — conformance: every template renders each language's level
      as a word in the extracted text.
- [ ] 5.4 `libs/resume-templates` — test: an overlay recorded under one template applies
      unchanged under another, for the four new paths.

## 6. The builder and the miniatures (`apps/web`)

- [x] 6.1 `libs/resume-templates` — the level control: a candidate adding a language chooses from
      the five `LANGUAGE_LEVELS` and is offered no other value. It landed in the KIT rather than
      in `apps/web` as planned: `LanguageList` reaches the field through `useField`, the same
      registry `EditableText` uses, so the control needs nothing from the application and every
      surface that can edit gets it without wiring.
- [ ] 6.2 `apps/web` — `features/template/templates/<id>/<Id>Thumb.tsx`: a supporting block in
      the miniatures whose reference shows one, and `thumbnails.css` boxes for it.
- [ ] 6.3 `apps/web` — test: the four sections appear in the builder on every template with an
      empty resume.

## 8. Renaming a section (added after review)

- [x] 8.1 `libs/core` — `section_headings` on `ResumeObject`, a loose
      `Record<string, string>` defaulted `{}` and listed in `CANDIDATE_ONLY_FIELDS`. Loose
      rather than keyed by the enum so a stale key cannot make the whole resume fail to parse
      and cost the candidate every OTHER edit.
- [x] 8.2 `libs/core` — `applyPresentation` seeds `section_headings` before the replacements
      run, so a resume stored before the field existed still takes a rename.
- [x] 8.3 `libs/core` — `presentationEdits` takes the template's `defaults` and refuses a value
      equal to one. Without it, merely opening a document reported one edit per section and
      marked it unsaved.
- [x] 8.4 `libs/resume-templates` — `FieldRegistry.defaults`,
      `useField(path, initial, templateDefault)` and `EditableText`'s `defaultValue`. Distinct
      from `placeholder`: a default PRINTS, a placeholder never leaves the screen.
- [x] 8.5 `libs/resume-templates` — `DocumentSection` draws its heading as an `EditableText` at
      `section_headings.<id>`, valued `heading || title`, so clearing it returns the section to
      the template's own word rather than leaving it nameless.
- [x] 8.6 `libs/resume-templates` — all seventeen templates pass
      `heading={resume.section_headings?.<id>}` to every section, including through
      `DescribedEntries` and `LanguageList`.
- [x] 8.7 `apps/web` — the save path carries the registry's defaults into `presentationEdits`.
- [x] 8.8 Tests: a rename applies, applies to a resume stored before the field existed, records
      nothing when untouched, and leaves no trace when typed back. `conformance.spec.tsx`
      asserts every section of every template is renameable.

## 9. The supporting sections take the template's own type (added after review)

- [x] 9.1 `libs/resume-templates` — `kit/described.css` and `kit/language.css` state STRUCTURE
      and inherit font, size and leading, as each template's own `__prose` class does. A size
      named in the kit would make these the only text on the page set by the kit.
- [x] 9.2 `libs/resume-templates` — the three dark-rail templates (`elegant`, `elegant-logos`,
      `polished`) style the new blocks with the SAME declarations their rails already apply to
      note titles, details and prose, rather than a copy of the values.
- [x] 9.3 `libs/resume-templates` — `executive` inks achievement and course titles, their mark
      and the language meter in navy, not in the hairline grey its accent defaults to (~1.6:1
      on the paper). A chosen accent still colours both; `executive.spec.tsx` resolves the
      stylesheet's variables to hold it.

## 7. The contract and the close-out

- [x] 7.1 `docs/template-contract.md` — the meter rule narrowed to "only where every step it
      shows is rendered from a stored value", with the donut chart and the portrait left
      exactly as they are. The kit table gains `DescribedEntries` and `LanguageList`.
- [x] 7.2 `openspec/ROADMAP.md` — the row for this change, and the `template-catalog-expansion`
      note amended so it no longer reads as though seventeen templates hold every section.
- [x] 7.3 Verify: `pnpm nx run-many -t test typecheck lint -p resume-templates web core
--skip-nx-cache`.
- [ ] 7.4 Verify in a browser, on at least one template per structural family: each new
      section renders where `design.md` says, the space control works in its gap, and a
      resume with no supporting data looks exactly as designed.
