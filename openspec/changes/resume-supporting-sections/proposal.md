# resume-supporting-sections

## Why

Seventeen templates are built, and every one of them renders the same five
sections: summary, skills, experience, education, certifications. The thirteen
references those templates were built from render **nine**. The four that no
template draws are not decoration:

| Section              | Appears in                                                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Achievements         | classic, ivy, modern, compact, contemporary, creative, double-column, double-column-logos, elegant, elegant-logos, polished, stylish, timeline — **all 13** |
| Courses              | ivy, modern, compact, contemporary, creative, double-column-logos, elegant, elegant-logos, polished, stylish                                                |
| Passions / Interests | compact, creative, double-column-logos, elegant, elegant-logos, polished                                                                                    |
| Languages            | modern, compact, elegant-logos, stylish, timeline                                                                                                           |

Achievements is in **every single reference**, usually directly under the
summary or at the top of the rail — the most prominent block on the page after
the name. The catalog ships thirteen templates that cannot draw it.

Three of the four are missing outright. The fourth, Languages, is worse than
missing: all seventeen templates draw it, and every one draws it from
`resume.skills.filter(isLanguages)` — whichever skills group a candidate
happened to name "Languages" — printed as a comma-separated run of keywords.
So it has **no level**, and therefore none of the five-dot meters its five
references draw; **no stored gap**, because it is not in `RESUME_SECTIONS` and
cannot have one; and it is written `languages.length > 0 &&` rather than
`|| authoring`, so a candidate with no such skills group **cannot see the
section in the builder and has no way to create one**. It is a section only a
candidate who already guessed the magic category name can reach.

This is not a template bug that thirteen stylesheets can fix, because the
`ResumeObject` has nowhere to put the content. A candidate cannot type an
achievement into the builder, so the builder cannot show one, so no template can
render one. The gap is in the domain, and it surfaces as seventeen identical
holes.

The workaround the catalog has today is `custom_sections`, and it is the wrong
shape for these four. A custom section renders through one generic entry layout
— title, qualifier, bullets — because a section carries content and never a
layout. But the references do not draw these four as generic entries. They draw
Achievements as an **icon, a bold title and a prose description**; Courses as a
**title and a description with no bullet**; Languages as a **name, a named
level, and a five-dot meter**. Those are three different shapes, and a template
can only choose between them if the record says which one it is holding.

## What Changes

- **Four new fields on `ResumeObject`**, each with the shape its references
  actually draw, and each defaulted empty so every résumé written before this
  change parses unchanged and nothing is migrated:

  | Field            | Shape                    | Why that shape                                                                         |
  | ---------------- | ------------------------ | -------------------------------------------------------------------------------------- |
  | `achievements[]` | `{ title, description }` | Every reference sets a bold title over a prose paragraph. Never bullets.               |
  | `courses[]`      | `{ title, description }` | Same shape; kept separate because the heading and its placement differ, not its parts. |
  | `passions[]`     | `{ title, description }` | Same again. Three fields rather than one tagged list — see design decision 2.          |
  | `languages[]`    | `{ name, level }`        | A named level, from a closed enum. See below.                                          |

- **`RESUME_SECTIONS` gains the four ids**, so each one arrives with the section
  rail, the adjustable gap above it and the spacing record that every other
  section already has, by construction rather than by seventeen templates
  remembering to wire it.

- **Every one of the seventeen templates renders all four**, placed and styled
  to its own reference. A template whose reference shows none of them still
  renders all four, because the builder must offer them everywhere — a candidate
  does not lose a section by changing template. Placement for a template whose
  reference is silent follows its nearest structural sibling, named in
  `design.md` decision 5.

- **An empty supporting section is offered while authoring and omitted when
  read.** This is the kit's existing rule — `(resume.x.length > 0 || authoring)`
  — and it is what makes "if the resume does not have that data it shows empty in
  the builder, but it must exist" true without putting an empty heading on a
  candidate's exported PDF.

- **`LanguageLevel` is a closed enum** — `native`, `fluent`, `advanced`,
  `intermediate`, `beginner` — and the five-dot meter the references draw is
  **rendered from that stored level**, five steps for five values. The
  `template-contract` rule that a template draws nothing where its reference
  shows a proficiency meter exists because no stored value backed one and a
  chart of invented proportions is something a candidate would be sending to an
  employer. A stored, candidate-chosen level backs this one, so the rule is
  **narrowed rather than broken**: a meter is drawn only where every step it
  shows is a value the record holds. `docs/template-contract.md` is amended to
  say exactly that, in the same pass.

- **The languages-from-skills workaround is retired in all seventeen
  templates.** `templates/skills.ts` reads the candidate's languages out of
  whichever `skills` group happens to be named "Languages" — a stopgap
  `executive-template` (#32) settled and `meridian-template` (#45) re-stated,
  for the field that did not exist. It exists now. `isLanguages` is deleted,
  every template reads `resume.languages`, the section becomes a real
  `DocumentSection` with the gap and rail that gives it, and a skills group a
  candidate calls "Languages" goes back to being an ordinary skills group
  instead of silently disappearing from the skills rail.

## Non-goals

- **The writer does not gain these fields.** `TailoredResumeSchema` omits all
  four, exactly as it omits `custom_sections`, so the pipeline cannot express a
  section it did not ground. An achievement can only ever have come from a
  candidate, which is what keeps the never-invent claim checkable. This costs
  nothing: the extractor and the writer prompts are untouched, so **zero LLM
  spend change and no prompt, schema or retry-cost change**.

- **No migration.** Four defaulted-empty arrays. A stored résumé parses
  unchanged and renders identically until a candidate types into one.

- **No icons invented per achievement.** Several references show a different
  glyph beside each achievement — a trophy, a star, a flag. Nothing in the
  record says which, and picking one per entry would be the renderer inventing
  meaning. Templates whose reference shows glyphs draw **one repeated mark** in
  the template's own accent, the way each already draws its bullet.

- **No proficiency meter for skills.** Only `languages` gains a level. A skills
  rating bar has no stored value behind it and `SkillGroupSchema` says so in its
  own description ("no rating bars, no years-per-skill").

- **No new section beyond these four.** `double-column`'s reference shows a "My
  Time" donut chart and `contemporary`'s shows a portrait; both remain governed
  by the contract's existing rule — a chart of invented proportions is drawn as
  nothing, a portrait as `InitialsAvatar`.

- **No reordering of the five sections that exist.** Supporting sections are
  placed around them; none of them moves.

## Capabilities

### Modified Capabilities

- `domain-model`: `ResumeObject` SHALL additionally hold `achievements[]`,
  `courses[]`, `passions[]` and `languages[]`, each defaulted empty, and
  `TailoredResume` SHALL NOT be able to express them.
- `template-rendering`: every template SHALL render all four supporting
  sections, and a template SHALL draw a proficiency meter only where every step
  it shows is backed by a stored value.
- `template-editing`: the builder SHALL offer all four supporting sections on
  every template, including when the résumé holds no entry for one.

## Impact

**Code**

- `libs/core/src/lib/resume.ts` — `AchievementSchema`, `CourseSchema`,
  `PassionSchema`, `LanguageSchema`, `LANGUAGE_LEVELS`, and the four fields on
  `ResumeObjectSchema`. `asResumeObject` widens a writer résumé with four empty
  arrays rather than one.
- `libs/core/src/lib/template.ts` — `RESUME_SECTIONS` gains `achievements`,
  `courses`, `passions`, `languages`.
- `libs/core/src/lib/tailoring.ts` — `TailoredResumeSchema` omits the four, as
  it already omits `custom_sections`. Asserted by test, not by reading.
- `libs/resume-templates/src/kit/` — **new**: `DescribedEntries.tsx` (the
  title-over-description block the three prose sections share) and
  `LanguageList.tsx` (name, level, meter). One definition each, because three
  sections and seventeen templates would otherwise be fifty-one answers to two
  questions.
- `libs/resume-templates/src/templates/<id>/` — all seventeen, plus each
  stylesheet.
- `libs/resume-templates/src/templates/skills.ts` — **deleted**, once all
  seventeen callers of `isLanguages` read `resume.languages` instead. Each
  template also loses the `resume.skills.length > languages.length` arithmetic
  that kept the languages group out of its skills rail, because there is no
  longer a group to exclude.
- `libs/resume-templates/src/templates/conformance.spec.tsx` — extended so the
  suite fails a template that renders fewer than nine sections, which is what
  stops this regressing template by template.
- `apps/web/src/features/template/templates/<id>/<Id>Thumb.tsx` — miniatures
  that draw a supporting block where their reference shows one.
- `docs/template-contract.md` — the meter rule, narrowed as above.

**Contracts and data**

- `ResumeObject` is widened additively; every stored document still parses.
- The export contract is unchanged — the renderer takes a `ResumeObject` and
  four more arrays arrive inside it.
- An overlay addresses `ResumeObject` paths, so a presentation recorded under
  any template applies unchanged; the four new paths are simply addressable
  where they were not before.

**Cost**

- **Zero LLM spend change.** No prompt, no schema the model sees, no new call.
  Every one of these fields is candidate-typed.

**PII**

- `achievements`, `courses`, `passions` and `languages` are **personal data** and
  are marked as such alongside the fields already carrying the `@pii` marker on
  `ResumeObjectSchema`. They live inside the résumé document, so they inherit
  its retention and its hard-delete path unchanged — deleting a résumé deletes
  them, and no new store, collection or TTL is introduced. `languages` in
  particular can carry national-origin signal, so it is never logged, never a
  span attribute, and never leaves the runtime: the observability rule that no
  payload enters a trace already binds it, and this change adds no exception.

**Ordering**

- After `template-catalog-expansion` (#84), which owns the seventeen templates
  this change edits. Building it first would mean writing these sections into
  templates that do not exist yet, and #84 would then have to re-add them.
- `builder-element-rail` (#80) owns the rail that offers a section. This change
  adds four members to `RESUME_SECTIONS` rather than changing how the rail
  works, so the two do not overlap; #80 is ordered first and this change
  inherits its rail.

**Risk**

- **Seventeen templates, four sections each.** Sixty-eight placements is where
  this change can quietly rot. Mitigated structurally rather than by care:
  `conformance.spec.tsx` already runs over `TEMPLATE_RENDERERS`, so the section
  count is asserted there once and a template that drops one fails the suite.
- **A résumé grows by four sections, so more of them run to two pages.** That is
  a real outcome and the right one — the content is the candidate's, and the
  density control and the space controls already exist to answer it. Recorded so
  a later "résumés got longer" report meets a decision rather than a surprise.
- **`isLanguages` is deleted while #32 and #45 still name it.** Their specs
  describe reading languages out of a skills group, which stops being true.
  Their requirements are modified here rather than left to contradict the code —
  the alternative is a spec that says two things.

- **A candidate who has a skills group called "Languages" sees it move.** Today
  that group is pulled out of the skills rail and printed under a Languages
  heading; afterwards it stays in the skills rail, and the new Languages
  section starts empty. Nothing is lost — every keyword is still on the page —
  but the résumé is not byte-identical across the change. Accepted rather than
  migrated: a category string is not reliable enough to promote into typed
  records with levels, and guessing that "Languages" means English/Native is
  exactly the invention this product exists not to do. The candidate retypes
  what they want in the new section, with the levels the old one could not hold.
