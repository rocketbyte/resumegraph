# document-styling

## Why

A candidate can change the typeface, the size scale, the document ink, and one
line's bold/alignment/ink. They cannot open up the space above a section that is
crowding the one before it, cannot tighten a resume that spills four lines onto a
second page, cannot change the colour a template rules its headings with, and
cannot restyle the whole document in one move.

Those are the ordinary adjustments someone makes to a document, and each is
currently either impossible or achieved by the wrong control — a candidate who
shrinks the **text scale** to close a gap has made every word smaller to fix a
margin.

`resume-document-formatting` (#30) already settled the principle this extends:
_"The rule is **no arbitrary presentation**, not 'no presentation'. A node may
take a bounded formatting value from the catalog … whose meaning is decided by
the template's stylesheet rather than by the caller."_ Fonts, inks and the
85–120% scale are already curated data in `libs/core`. Spacing and accent colour
simply have not been added yet.

Bounded rather than free, and the reason is in the codebase rather than in
taste. `INK_COLORS` states it: _"deliberately dark and low-chroma: a resume is
read on paper and in an ATS, and a palette is what keeps 'readable when printed
in greyscale' true."_ Free colours produce resumes that vanish in greyscale;
free margins produce a fourth page the knowledge base's length rule exists to
prevent. Every template card advertises ATS guarantees, and a bounded set is the
only version of this where those cards stay true — because every reachable
combination can be enumerated and tested.

## What Changes

- **Section spacing.** Extra space above any section, from a small named set
  (`none` / `sm` / `md` / `lg`). This is the control a candidate actually wants
  when a section feels cramped, and it leaves the type scale alone.

- **Document density.** One control that opens or tightens the spacing of the
  whole document — a multiplier on the template's own rhythm, not a set of
  measurements. The direct answer to "it nearly fits on one page."

- **Accent colour.** What a template paints its rules, headings and header band
  with, drawn from the **existing ink palette** rather than a second one — the
  same six colours already vetted for greyscale printing.

- **Per-field space.** The same named spacing, applied to an individual bullet
  list or field, for the one place a document needs air that the section rule
  does not cover.

- **Themes.** Named presets bundling typeface, ink, accent and density, so a
  candidate who does not want to make four decisions makes one. A preset
  **writes concrete values** and is not itself stored, so a document's appearance
  never depends on a definition that might later change under it.

- **The template still owns what the values mean.** A token names an intention;
  the template's stylesheet decides what `roomy` measures. No control emits a
  pixel, a colour literal, a class name or a style object, and
  `FORBIDDEN_NODE_PROPS` is unchanged.

## Capabilities

### New Capabilities

None. This extends an existing capability's catalogs and controls.

### Modified Capabilities

- `template-rendering`: the document style gains accent and density, and a
  template renders under them.
- `template-editing`: the formatting controls gain section spacing, density,
  accent and themes — all bounded, all from the catalog.

## Impact

- **Code**: `libs/core/src/lib/template.ts` (spacing/density/accent/theme
  catalogs, `DocumentStyleSchema`, `FieldFormatSchema`, a new section-spacing
  list on the presentation); both template stylesheets; `FormatToolbar`;
  `presentation-context`.
- **Stored data**: additive and optional throughout. A presentation with no
  accent, density or section spacing renders exactly as it does today, so
  **nothing migrates**.
- **API**: none. `PUT /runs/:id/presentation` already carries the presentation
  and validates it with the same schema.
- **LLM cost**: **zero change.** No prompt, node, model call or model-output
  field is touched.
- **PII**: none added. Spacing and colour tokens are presentation, not personal
  data; they ride on a presentation already scoped, retained and deleted with its
  run.
- **Ordering**: depends on no lower-numbered change. The catalogs are
  framework-free domain data, and the controls read them the way the existing
  font and ink controls already do — so this can be built before #34's editor
  rewrite without violating the ascending-order rule.

## Non-goals

- **No free values.** No pixel entry, no colour picker, no arbitrary CSS. Bounded
  is the whole design, not a first step toward unbounded.
- **No non-ATS or "design" template category.** Every template keeps its ATS
  guarantees, and every reachable combination is tested against them.
- **No layout control.** Margins of the page, column structure, section order and
  position remain the template's. This adds air between things; it does not move
  them.
- **No per-word styling.** Formatting stays per field, as #30 decided — no mark
  model, so the stored resume remains the strings the writer produced.
- **No template redesign.** Both templates keep their current appearance as the
  default value of every new token.
