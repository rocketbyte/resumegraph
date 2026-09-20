# The resume template contract

Every resume template offers the same editing capabilities: section rails with adjustable space,
entries that can be added, moved, removed and spaced, editable skills groups, and contact fields
offered while editing. The capabilities are **shared components**. A template decides only where
they sit and how they look.

`libs/resume-templates/src/templates/conformance.spec.tsx` runs over every template in
`TEMPLATE_RENDERERS` and fails if a template opts out. Registering a template enrols it.

## Wiring a new template

1. **Catalog**: `libs/core/src/lib/template.ts` → an entry in `TEMPLATES` with `name`,
   `description`, `page`, `columns` and `ats`. Every `ats` line must be true of the rendered
   document.
2. **Renderer**: `libs/resume-templates/src/templates/<id>/`:
   - `<Id>Document.tsx`;
   - `entries.tsx` (experience, education and custom entries);
   - `<id>.css`;
   - `<id>.spec.tsx` for the template's own appearance and ATS claims.
3. **Registry**: `libs/resume-templates/src/registry.ts`, plus the stylesheet `@import` in
   `libs/resume-templates/src/document.css`.
4. **Thumbnail**: `apps/web/src/features/template/templates/<id>/<Id>Thumb.tsx` and
   `thumbnails.ts`.
5. **Landing page**: optional. The gallery is a curated shop window rather than
   one panel per catalog entry — see `apps/marketing/src/render.ts`. To add
   one, follow the `add-template-preview` skill and work from a rendered PDF.
6. **Reference**: `docs/template-references/<id>.png`, which is what the
   template is checked against.

## The document: use the kit

`libs/resume-templates/src/kit/` holds everything a document would otherwise copy:

| Need                                                                     | Use                                                                           |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| A named section (summary, skills, experience, education, certifications) | `<DocumentSection id title className headingClassName>`                       |
| Style variables on the root                                              | `style={documentStyle('<prefix>', useDocumentStyle())}`                       |
| Contact details                                                          | `contactLines(resume.contact, [order], authoring)`, each with its placeholder |
| Initials                                                                 | `monogram(resume.name)`                                                       |
| A skills group printed as bullets only                                   | `BulletSkillGroup` inside `<Collection section="skills" gap={false}>`         |

Beyond the kit:

- **Repeatable content goes through `Collection`**: experience, education, skills, links. Custom
  sections go through `CustomSections`, with the template's own entry component.
- **Entry components** spread `itemProps` onto their root element and render `chrome` inside it.
  They receive no mutators.
- **Fields are `EditableText` / `EditableBulletList` / `EditableInlineList`**, with the item's
  own `path` and a `PLACEHOLDERS` entry.
- **An empty section** is omitted when read and offered when authoring:
  `(resume.x.length > 0 || authoring) && …`, where `authoring = useAuthoring() !== null`.
- **Pagination attributes:** `data-block` on each unit that moves whole to the next page,
  `data-keep-with-next` on headings (`DocumentSection` does this), `data-split` on a keyword
  list, and `data-flow` on each structural column.
- **Document order is reading order.** In two columns, the column that is read first is written
  first.

## The stylesheet

On the template root:

```css
.tpl-<id> {
  --tpl-space-unit: calc(<rhythm>pt * var(--<p>-scale) * var(--<p>-density));
  --tpl-space-margin: <the page's side margin>;
}
```

- **Add the recorded space** to the `margin-top` that sets the rhythm of sections and entries:
  `calc(<rhythm> + var(--tpl-space-height, 0px))`. Never replace the margin.
- **Where margins collapse**, restate the neighbour's margin before adding the space. A first
  entry under a heading uses `calc(<heading margin-bottom> + var(--tpl-space-height, 0px))`.
  Otherwise the gap is lost inside the heading's margin.
- **Space sections with a top margin between them** (`section + section`). A bottom margin
  collapses with the recorded top margin.
- **A column against the page's right edge** sets
  `--tpl-rail-right: auto; --tpl-rail-left: calc(100% + var(--tpl-space-margin) + 12px);`
  so that its rails stand in the right margin.
- **Colours and fonts come from variables** on the root: `--<p>-font`, `--<p>-ink`, `--<p>-scale`,
  `--<p>-accent` and `--<p>-density`, with defaults declared in the stylesheet.

## What a design asks for and the resume does not hold

A template never invents content. Where a reference shows a **portrait** draw
`InitialsAvatar`, where it shows a **logo** draw `InitialsChip`, and where it
shows a **chart or a proficiency meter** draw nothing: no stored value backs
one, and a chart of invented proportions is something a candidate would be
sending to an employer.

## Two shapes that keep biting

- **Never put an editable container inside CSS `columns`.** A box that spans a
  column break is fragmented, and a fragment can hold neither its outline nor
  its rail — the pill lands inside the page. Use a grid, or move the columns
  inside the item.
- **A painted rail is a COLUMN with a background**, not a panel given a height:
  a panel measured against the page appears on page one and nowhere else,
  where a grid item's background is repainted on every fragment. Force it with
  `print-color-adjust: exact`, and say so in the `ats` lines.

## Verifying

```sh
pnpm nx run-many -t test typecheck lint -p resume-templates web core --skip-nx-cache
```

Also check the template in a browser:

- point at each section and at an entry, and drag the space control;
- with no recorded space, the document should look exactly as designed.
