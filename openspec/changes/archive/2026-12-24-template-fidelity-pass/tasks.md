# Tasks — template-fidelity-pass

## Phase 1: shared skills, certifications and languages layout

- [x] 1.1 `libs/resume-templates`: `kit/GridSkillGroup.tsx` and `kit/skill-grid.css` — one row per
      group, label column, auto-fitting skill cells, stacked in a narrow column; imported by
      `document.css`
- [x] 1.2 `libs/resume-templates`: `groups: grid` in the compiler (schema, emitter, compiler test)
- [x] 1.3 `libs/resume-templates`: a kit test — one `li` per skill, no comma, category editable
- [x] 1.4 `libs/resume-templates`: `kit/language.css` lays name, level and meter in fixed columns
- [x] 1.5 `libs/resume-templates`: switch Classic, Ivy League, Elegant, Elegant with Logos,
      Contemporary and Polished to `groups: grid`, and every comma-run certifications section to
      `as: bullets`; regenerate; `check-templates` reports nothing else changed
- [x] 1.6 `docs/template-contract.md`: the new option and its custom properties
- [x] 1.7 Look at Classic (main column) and Elegant (sidebar) in the gallery, reading and editing;
      run `pnpm nx run-many -t test typecheck lint -p resume-templates web core`

## Phase 2: per-template fidelity

Each template compared with its reference (`docs/template-references/<id>.png`) and corrected in
its own description and stylesheet (`libs/resume-templates`).

- [x] 2.1 Harvard
- [x] 2.2 Ivy League
- [x] 2.3 Classic
- [x] 2.4 Compact
- [x] 2.5 Timeline
- [x] 2.6 Modern
- [x] 2.7 Stylish
- [x] 2.8 Creative
- [x] 2.9 Contemporary
- [x] 2.10 Double Column
- [x] 2.11 Double Column with Logos
- [x] 2.12 Elegant
- [x] 2.13 Elegant with Logos
- [x] 2.14 Polished
- [x] 2.15 Executive
- [x] 2.16 Meridian
- [x] 2.17 Cobalt

## Phase 3: shared fixes found in phase 2

- [x] 3.1 `libs/resume-templates`: every contact detail carries `tpl-contact--<field>`; `icons: true`
      on `contact` / `links` draws `kit/contact-icons.css` (schema, emitter, compiler test)
- [x] 3.2 Contact icons in Compact, Timeline, Modern, Stylish, Creative, Contemporary, Double
      Column, Double Column with Logos and Polished, per their references; Elegant and Elegant with
      Logos moved from their own icon rules to the shared hook
- [x] 3.3 `kit/described.css` and `kit/language.css`: the first entry, and first-row cells of the
      grid variant, take recorded space, below the heading's margin restated by every template in
      `--tpl-heading-gap`
- [x] 3.4 Keyword variables scoped to their template root in Compact, Creative, Double Column,
      Double Column with Logos, Modern, Stylish and Timeline
- [x] 3.5 Executive: both skills columns start at the same height
- [x] 3.6 Meridian: language meter in the ink; terracotta stays on the contact rule
- [x] 3.7 Dead keyword rules removed from Classic, Ivy League, Elegant, Elegant with Logos,
      Contemporary and Polished, and their `--tpl-skill-grid-*` tuned
- [x] 3.8 `libs/core` catalog and `apps/web` messages: Contemporary and Double Column descriptions,
      Contemporary's skills line; logo templates' thumbnails drop the portrait disc
- [x] 3.9 `docs/template-contract.md`: contact field classes, `icons`, `--tpl-heading-gap`
- [x] 3.10 Marketing static render, parity and render specs pass

## Follow-up

- [x] 4.1 Harvard: Languages and Interests are ordinary headed sections rather than run-in
      labelled lines under the skills; languages read "**English** (Fluent)" with no meter, and
      interests are described entries like Achievements
