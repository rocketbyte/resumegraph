# template-layouts

## Why

The template description format (#111) describes a single column of sections under a fixed
header. Twelve of the seventeen templates are two-column, and designs worth adding have more:
three columns, a band across the top, a split inside a column. Each of those is a hand-written
component today. The resume template builder is meant to become a standalone library, so its
format has to describe layouts in general rather than the two that exist.

## What Changes

The description becomes a **layout tree**, replacing the previous `header` and `sections` fields:

- **Rows and stacks, nested to any depth.** A `row` lays its children side by side with any number
  of columns, and a `stack` lays them top to bottom. Both can hold rows and stacks.
- **Leaves.** The header parts (`name`, `headline`, `contact`, `avatar`) and the resume's sections
  can go anywhere in the tree. A section is named by its resume field (`experience`), and its kind
  follows from the field, so most sections are one word.
- **CSS stays in charge.** Every container can have a `tag`, a `class`, and custom properties
  (`vars`). Its size in a row is set with `span` (a share of the width) or `width` (a fixed length),
  and the space between children with `gap`. All of these become CSS variables, not inline
  declarations. The defaults a row brings live in the kit's `layout.css` and have zero specificity,
  so the template's stylesheet always wins.
- **Pagination rules are checked when the description is validated**, not discovered on paper:
  - every column of a row that holds sections becomes a flow of its own;
  - such a row is the last thing holding sections in its parent;
  - a `block` (kept on one page) never holds sections.
- **Every piece the catalog uses** joins the format, found by surveying all 17 templates:
  - layout: fixed-heading panels shown only when the resume has the content (`heading`, `when`);
  - parts: a monogram, separate contact lines, a links list, the location as plain text, and
    literal text;
  - sections: inline and bullet skill groups with the kit's keyword classes, and certifications as
    bullets; every section can take its own section and heading classes;
  - entries: conditional nodes (`when` / `whenAny`), fragments, logo chips, decorative elements,
    and literal or absent guidance;
  - also carried over: kit modifier classes from an enumerated list, localized separators, and
    further title keys.
- **A `component` slot** renders a small hand-written component beside the description, for the
  one piece a design needs that the format does not say (Cobalt's SVG crest).

All 17 templates are described and generated. Each was converted with its hand-written original
kept beside it, and compared DOM for DOM over full, empty and awkward resumes, read-only and in
the editor. That is 90 comparisons for the 15 converted here, all identical apart from the row
marker. 2,470 lines of description replace 6,985 lines of hand-written TSX.

## Capabilities

### Modified Capabilities

- `template-compiler`: the description is a layout tree of rows, stacks, header parts and
  sections, styled through classes and custom properties.

## Impact

- `libs/resume-templates`:
  - `src/compiler/` (schema, emitter, tests) and the new `src/kit/layout.css`;
  - every template under `templates/` (descriptions; generated `.tsx`); `cobalt/crest.tsx`;
  - `docs/template-contract.md`, section "Declarative templates".
- The library stays decoupled: no new dependency, and nothing outside `libs/resume-templates`.
- A template can still be written by hand; it gets the same registry, kit and conformance suite.
- **PII:** none. **Zero LLM spend.**
