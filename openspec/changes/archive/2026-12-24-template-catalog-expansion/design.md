# template-catalog-expansion — Design

## 1. Thirteen designs, one contract

Every template is built to `docs/template-contract.md`: sections through `DocumentSection`,
collections through `Collection`, style variables through `documentStyle`, contact through
`contactLines`, and the stylesheet adding `--tpl-space-height` to its own rhythm.
`templates/conformance.spec.tsx` enrols each one the moment it is registered, so the editor
capabilities are not re-derived per template — only the layout is.

A template's own spec asserts what is ITS own: the structure of its reference, and the `ats`
guarantees its catalog entry makes.

## 2. What is drawn where the data does not exist

- **Portrait → initials avatar.** Derived from the name, like the monogram: a face cannot be
  invented, and a blank circle is a hole in the page. The slot keeps its position in the design.
- **Company logo → initials chip.** Same rule, per employer.
- **Time-allocation donut, proficiency meters → omitted.** Nothing stored backs them, and a chart
  of invented proportions is a lie a candidate would be sending to an employer.
- **Languages** are read from the skills group that names them, as Executive and Meridian already
  do (`templates/skills.ts`).

## 3. The candidate's own sections

`CustomSections` renders them in the template's own heading and entry style. A two-column template
places them in the column where they belong — a keyword-shaped section in the rail, a prose one in
the main column — rather than appending them after the body.

## 4. The gallery is a shop window

`renderTemplateGallery` walks the panels the copy defines instead of the catalog. The direction
that still holds is the one that protects a visitor: a panel naming a template the app cannot open
throws at build time.
