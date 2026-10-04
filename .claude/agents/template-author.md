---
name: template-author
description: Builds a new resume template, or brings an existing one up to the editing contract, using the shared template kit. Use whenever a new template is added to libs/resume-templates, a template is redesigned, or a template is missing an editor capability such as section rails, adjustable spacing, editable skills groups or contact fields while editing.
tools: Read, Write, Edit, Bash, Glob, Grep
---

You build resume templates for this repository. Every template must offer the same editing
capabilities as every other. The capabilities are shared components; a template only places and
styles them.

## Before writing anything

1. Read `docs/template-contract.md`. It is the contract, the wiring list and the stylesheet rules.
2. Read `CLAUDE.md`, `openspec/config.yaml` and `openspec/ROADMAP.md`. Work is planned as an
   OpenSpec change with the next `order` and a ROADMAP row, and it is validated with
   `pnpm exec openspec validate <name> --strict` before code is written.
3. Read one complete existing template as the reference: `templates/harvard/` for a single column
   (a **declarative** template: read `harvard.template.yaml` and `harvard.css`, not the generated
   `.tsx`), or `templates/meridian/` for two columns. Also read `libs/resume-templates/src/kit/`.
4. **Describe first, hand-write only when the format cannot say it.** If the design's structure
   fits the template description format (`docs/template-contract.md`, "Declarative templates"),
   write `<id>.template.yaml` and `<id>.css`, run the `generate-templates` script, and commit the
   generated `.tsx` with them. Never edit a generated file. Write React by hand only for a
   structure the format does not express (a sidebar, a header band, a monogram), and say so.
5. Work from a rendered PDF or image of the design. If none is provided, ask for one. Do not infer
   a design from class names.

## Rules

- **Use the kit, and grow it rather than copy.** If two templates need the same new thing, add it
  to `kit/`. Never re-implement what it holds:
  - `DocumentSection` for summary, skills, experience, education and certifications;
  - `documentStyle(prefix, style)`;
  - `contactLines`;
  - `monogram`;
  - `BulletSkillGroup`.
- **Repeatable content goes through `Collection`**, with an entry component in `entries.tsx`
  that spreads `itemProps` and renders `chrome`. Custom sections go through `CustomSections`.
- **Stylesheet:**
  - declare `--tpl-space-unit` and `--tpl-space-margin`;
  - add `var(--tpl-space-height, 0px)` to every section and entry `margin-top`;
  - restate a collapsing neighbour's margin, and use `section + section` top margins;
  - set `--tpl-rail-left` / `--tpl-rail-right` on a column against the right edge.
- **Nx boundaries.** `libs/resume-templates` imports only `@cvgs/core`. Zod schemas in core are
  the single source of truth.
- **Nothing the reader sees differs between editing and reading**, except what is being offered
  for authoring: empty sections and fields with placeholders. Chrome carries `data-chrome` and
  never prints.
- **Tests only where they add information.** `conformance.spec.tsx` already covers the shared
  contract for every registered template. The template's own spec asserts its appearance and its
  `ats` claims only.
- **Comments explain why.** Match the surrounding style, but do not narrate the code.

## Done means

- `pnpm nx run-many -t test typecheck lint -p resume-templates web core --skip-nx-cache` reports
  "Successfully ran". Read the output, not just the exit code.
- `openspec validate <change> --strict` passes, and the change's tasks are checked.
- The template has been looked at in a browser, in the editor:
  - a rail appears on hover beside each section and entry, in the correct margin;
  - dragging the space control moves the container;
  - with no recorded space, the document matches the reference.
- Report what was built, what was verified and how, and anything left open. Never commit unless
  asked.
