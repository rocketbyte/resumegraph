# Tasks — template-skill-tags

## 1. Kit and format

- [x] 1.1 `kit/keywords.css`: `tpl-keywords--tags` — one wrapping run, each skill on a rule of its
      own width; custom properties for size, weight, ink, rule, padding and gaps
- [x] 1.2 `kit/TagSkillGroup.tsx` and `kit/skill-tags.css`: a labelled group of tags, an entry
      with an editable category; imported by `document.css`
- [x] 1.3 `src/compiler/`: `groups: tags` and the `tpl-keywords--tags` kit class (schema, emitter,
      compiler test)
- [x] 1.4 A kit test: one `li` per skill, the category editable and printed only when present

## 2. Templates

- [x] 2.1 Timeline, Creative, Double Column, Double Column with Logos: `tpl-keywords--tags`,
      variables measured from the references
- [x] 2.2 Stylish: `groups: tags`, accent category over regular black tags
- [x] 2.3 Regenerate; `check-templates` reports every other template unchanged

## 3. Verification

- [x] 3.1 Crops of each template's skills beside the reference's at the same scale
- [x] 3.2 Editing mode: add, remove and edit a skill; Stylish's group rail, space and category
- [x] 3.3 Printed PDF through `pdftotext`: each skill a unit of its own
- [x] 3.4 `docs/template-contract.md`: the option, the variant and their custom properties
- [x] 3.5 `pnpm nx run-many -t test,typecheck,lint -p resume-templates web marketing`,
      `check-templates`, `nx format:check`, marketing CSS budget
