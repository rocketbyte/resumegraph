# resume-supporting-sections — design

## Context

Seventeen templates render five sections. Their thirteen references render nine.
The four that are missing — Achievements, Courses, Passions/Interests,
Languages — cannot be added by editing stylesheets, because `ResumeObject` has
nowhere to hold their content.

Three are absent outright. The fourth is present in a shape that cannot be
fixed in place: every template computes `resume.skills.filter(isLanguages)`,
prints the matching group's keywords as a comma run, and hides the heading when
no group matches. There is no level, so no meter; no `RESUME_SECTIONS` member,
so no gap and no rail; and no `|| authoring`, so the builder never offers it.

## Goals / Non-Goals

**Goals**

- Four supporting sections, each with the shape its references draw.
- Every template renders all four, so switching template never loses a section.
- Each one is offered empty in the builder and omitted from a read-only page.
- The meter the references draw is backed by a stored value, or not drawn.

**Non-Goals**

- The writer expressing any of them (`TailoredResume` omits all four).
- Migrating an existing "Languages" skills group into typed records.
- A per-entry icon, a skills rating bar, a donut chart, or a portrait.
- Reordering the five sections that already exist.

## Decisions

### 1. Four first-class fields, not four seeded `custom_sections`

`custom_sections` already exists and already renders on every template, so the
cheap answer is to seed four of them with the right headings. Rejected, for
three reasons that compound.

A custom section renders through **one** generic entry layout — title,
qualifier line, bullets — deliberately, because "a section carries content; it
never carries a layout". That is the right rule and it is exactly why these
four do not fit it: the references draw **three different shapes**. Achievements
is a bold title over a prose paragraph, never bullets. Courses is the same two
parts with a different heading and a different place on the page. Languages is a
name, a named level and a meter — which has no expression in `{title, detail,
bullets}` at all. A template can only choose a shape if the record says which
shape it is holding, and a `heading` string of `"Languages"` is a magic value,
which is the mistake `isLanguages` already made once.

Second, `custom_sections` carries `author: 'candidate'`, and that field exists
to keep the never-invent claim checkable. Pre-seeding four of them would mint
candidate-authored records the candidate did not author, which makes the
attribution field mean less precisely where it is load-bearing.

Third, a custom section is addressed by a minted `id`, so "the Achievements
section" is a different object in every resume. Nothing — not the rail, not the
spacing record, not a test — can name it across documents.

### 2. Three prose fields, not one list tagged by kind

`achievements`, `courses` and `passions` share a shape: `{ title, description }`.
The tempting compression is one `highlights[]` with a `kind` discriminator.

Rejected. The three differ in **where they sit** — Achievements is high on the
page (under the summary or at the top of the rail), Courses is low, Passions is
last — and a template resolves placement at render time from the field it is
reading. With one tagged list, every template filters the same array three times
and re-derives the kind, which is `isLanguages` again: behaviour keyed off a
string that a rename silently breaks. Three fields make placement a property of
the code rather than of a value.

They also differ in **presence**: Achievements is in 13 references, Courses in
10, Passions in 6. Those are three independent sections that happen to share a
shape, and a shared shape is a reason to share a _component_, not a field.

The shape is shared once, in `DescribedEntries`.

### 3. An achievement is a title and a paragraph — never bullets

Every reference sets an achievement as a bold or accented title with a short
prose paragraph under it. Not one draws bullets. `description` is therefore a
single `string`, not `string[]`, so the schema cannot express a list the page
has no way to set. This is the same discipline `SkillGroupSchema` applies when
it says "no rating bars, no years-per-skill, no prose" — the record refuses the
shape the design refuses.

### 4. `LanguageLevel` is a closed enum, and the meter is rendered from it

Five references draw a five-dot meter beside each language. `docs/template-
contract.md` currently says to draw nothing there, and the stated reason is
precise: _no stored value backs one, and a chart of invented proportions is
something a candidate would be sending to an employer._

That reason is about provenance, not about dots. A stored, candidate-chosen
level does back a meter. So the rule is **narrowed to what it was protecting**:

> A template MAY draw a proficiency meter only where every step it shows is
> rendered from a value the resume holds. Where no stored value backs one, it
> draws nothing.

`LANGUAGE_LEVELS = ['native', 'fluent', 'advanced', 'intermediate', 'beginner']`
— five values, so the five-dot meter is a direct rendering of the enum's index
rather than a percentage anyone chose. A sixth value would break that
correspondence, which is a feature: the enum and the mark are the same fact.

The level is also **always printed as its word**, beside the dots, in every
template. The dots are the decoration; the word is the content. A resume whose
meaning survives only in a row of filled circles is unreadable to an ATS, and
`double-column`'s donut chart is refused for the same reason this meter is
allowed — one is backed and legible as text, the other is neither.

`native` fills five, `beginner` fills one. No zero state: a language the
candidate does not speak is not on the resume.

### 5. Placement per template

Read off each reference. The column names are the template's own structural
columns; "—" means the reference does not show that section, and the placement
is inherited from the template's nearest structural sibling, named in the last
column.

| Template              | Achievements           | Courses            | Passions               | Languages          | Inherits from   |
| --------------------- | ---------------------- | ------------------ | ---------------------- | ------------------ | --------------- |
| `classic`             | after Education, 2-col | — after Skills     | — last                 | — after Skills     | own ref + ivy   |
| `ivy`                 | after Education, 3-col | after Skills       | — last                 | — after Courses    | own ref         |
| `timeline`            | after Education, 2-col | — after Skills     | — last                 | — after Skills     | own ref         |
| `modern`              | rail, under Summary    | rail, after Skills | — rail, last           | main, after Educ.  | own ref         |
| `compact`             | rail, top              | rail, after Skills | rail, last             | main, after Educ.  | own ref         |
| `contemporary`        | rail, after Summary    | rail, last         | — rail, last           | — main, after Educ | own ref         |
| `creative`            | rail, after Skills     | main, after Educ.  | rail, last             | — rail, last       | own ref         |
| `double-column`       | rail, top              | — rail, after Sk.  | — rail, last           | — main, after Educ | own ref + d-c-l |
| `double-column-logos` | rail, top              | rail, after Skills | rail, last             | — main, after Educ | own ref         |
| `elegant`             | rail, top              | rail, after Skills | rail, last             | — main, after Educ | own ref         |
| `elegant-logos`       | rail, top              | — rail, after Sk.  | rail, last (Interests) | main, after Educ.  | own ref         |
| `polished`            | rail, top              | rail, after Ach.   | rail, last             | — main, after Educ | own ref         |
| `stylish`             | rail, top              | rail, after Skills | — rail, last           | main, after Educ.  | own ref         |
| `harvard`             | — after Education      | — after Skills     | — last                 | — after Skills     | classic         |
| `executive`           | — rail, top            | — rail, after Sk.  | — rail, last           | — main, after Educ | elegant         |
| `meridian`            | — rail, top            | — rail, after Sk.  | — rail, last           | — main, after Educ | elegant         |
| `cobalt`              | — rail, top            | — rail, after Sk.  | — rail, last           | — main, after Educ | elegant         |

Two rules make the "—" cells principled rather than arbitrary:

- **A supporting section joins the column its siblings are in.** Achievements
  and Courses are scanning material and go where the template already puts
  scanning material; on a two-column template that is the rail, on a one-column
  template it is after the substance it supports.
- **Passions is always last in its column**, because it is the least load-bearing
  thing on a resume and every reference that shows it puts it there.

The four templates with no reference (`harvard`, `executive`, `meridian`,
`cobalt`) inherit from the reference-backed template closest in structure —
Harvard is one column like Classic; the other three are rail-plus-main like
Elegant. Their own `*.spec.tsx` asserts the placement, so an inherited decision
is held in place by the same test a measured one is.

### 6. Two shared kit components, not fifty-one implementations

Three prose sections across seventeen templates is fifty-one places to write the
same title-over-paragraph block, and the contract already says a template
"places and styles" a shared capability and "never re-implements" it.

- **`DescribedEntries`** — the collection, the entries, the editable title and
  description, the add/remove/move chrome, the placeholders. It takes the
  section id and the field path; a template passes its own classes and decides
  nothing else about behaviour.
- **`LanguageList`** — the name, the level word, and the meter. The meter is
  `aria-hidden`, because the level word beside it is the accessible content and
  a screen reader announcing five circles is noise.

Both live in `libs/resume-templates/src/kit/`, beside `BulletSkillGroup` and
`InlineSkillGroup`, which exist for exactly this reason.

### 7. Offered empty, omitted when read

The kit rule is already written: `(resume.x.length > 0 || authoring) && …`,
where `authoring = useAuthoring() !== null`. Applying it to the four supporting
sections is what makes the requirement true in both directions at once — the
builder shows an empty Achievements section a candidate can type into, and the
exported PDF of a resume with no achievements has no Achievements heading.

This is also the one behaviour `Languages` does not have today, and getting it
is most of why the section is being rebuilt rather than extended.

### 8. `RESUME_SECTIONS` gains four members rather than a composition model

Its comment states the existing position: a fixed enum of the sections a
`ResumeObject` has, "deliberately NOT a composition model". Adding four members
keeps that position exactly — they are four more sections the object has — and
each one inherits the rail, the adjustable gap and the stored spacing record
with no per-template wiring. Making sections addable and orderable remains a
larger change this one does not start.

## Risks / Trade-offs

- **Sixty-eight placements.** Mitigated structurally: `conformance.spec.tsx`
  runs over `TEMPLATE_RENDERERS` and asserts every template renders all nine
  sections when authoring, so a template that drops one fails the suite rather
  than shipping a hole. This is the same mechanism that already stops a template
  opting out of the editing capabilities.
- **Resumes get longer.** Four more sections push more documents to two pages.
  The content is the candidate's and the density and space controls already
  answer it; recorded so a later report meets a decision.
- **A "Languages" skills group stops being special.** Covered in the proposal's
  risk list: nothing is lost from the page, but the resume is not byte-identical
  across the change, and that is preferred to guessing levels from a category
  string.
- **`LANGUAGE_LEVELS` has five values because the meter has five dots.** The
  correspondence is deliberate and it is also a constraint: adding "elementary"
  later means re-deciding what the meter shows. Stated here so that decision is
  made knowingly rather than discovered.

## Migration Plan

None. Four `.default([])` arrays: every stored resume parses unchanged and
renders identically until a candidate types into one. The only visible change to
an existing document is the Languages group described above.

## Open Questions

- Should `languages` accept a free-text level for a candidate whose proficiency
  is stated on a scale this enum does not carry (e.g. a CEFR "C1")? Deferred: no
  reference shows one, and the enum can widen additively without a migration.
