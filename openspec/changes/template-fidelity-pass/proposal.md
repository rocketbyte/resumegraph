# template-fidelity-pass

## Why

Six templates print every skills group as one comma run and drop the group's category: Classic
reads "PPC Campaign Management, Google Ads, SEO, CRO, Microsoft Excel, Data Analysis", with
"Marketing" and "Analysis" gone. Fourteen templates print certifications the same way. Languages
put the level word straight after the name, so the levels start at a different place on every
row. A reader sees a jumble where the design shows columns, and the templates have drifted from
their references in other ways that nobody has gone back to check.

## What Changes

**Phase 1 — shared layouts (the kit and the format):**

- A skills layout, `groups: grid`: an invisible table, one row per skills group, the category in a
  label column and its skills in a grid of auto-fitting columns, one skill per cell, no commas and
  no borders. In a narrow column it becomes a subheading over one skill per line. Each group is an
  addressable entry (rail, space, move, remove) with an editable category, and each skill is a
  list item that is edited, added and removed on its own.
- The template sets only custom properties (label width, column width, gaps, label ink); the
  shape lives in `kit/skill-grid.css`.
- Certifications print as a list (`as: bullets`, which exists) rather than a comma run.
- Languages lay out name, level and meter in fixed columns, so the levels and meters line up
  from row to row.
- The six `groups: inline` templates (Classic, Ivy League, Elegant, Elegant with Logos,
  Contemporary, Polished) move to `groups: grid`, and every template whose certifications were a
  comma run moves to `as: bullets`.

**Phase 2 — per-template fidelity:** each template is compared with its reference and corrected
in its own description and stylesheet.

**Phase 3 — shared fixes phase 2 found:** contact details carry their field's class and an opt-in
icon (`icons: true`, `kit/contact-icons.css`); the first supporting entry and language take
recorded space below the heading's restated margin (`--tpl-heading-gap`); template variables are
scoped to their root; catalog descriptions match the renders.

## Capabilities

### Modified Capabilities

- `template-compiler`: skills groups can be described as a grid.
- `template-rendering`: skills, certifications and languages print in aligned columns.

## Non-goals

- Harvard's own `skillGroup` entry ("Category: a, b, c" on one line) is a deliberate choice of
  that template and is left to phase 2.
- No rating bars or proficiency for skills; `SkillGroupSchema` holds none.
- Dragging a skill sideways in a multi-column grid: bullet lists reorder vertically, as the boxed
  keyword lists already do.

## Impact

- `libs/resume-templates`: `src/kit/GridSkillGroup.tsx`, `src/kit/skill-grid.css`,
  `src/kit/language.css`, `src/compiler/` (schema, emitter, test), `src/document.css`, the
  descriptions of the switched templates and their generated `.tsx`.
- `docs/template-contract.md`: the new options.
- `libs/resume-templates`: `src/kit/contact-icons.css`, `src/kit/described.css`.
- `libs/core`: catalog descriptions of Contemporary and Double Column; `apps/web`: their messages
  and the logo templates' thumbnails.
- `apps/marketing`: the pruned template CSS grows by the grid's rules; no code change.
- **PII:** none; rendering only. **Zero LLM spend.**
