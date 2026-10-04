# declarative-templates

## Why

A resume template is about 1,000 lines today — a React document (~300), its entry layouts (~300)
and its CSS (~400) — 12,000 lines across 17 templates. Most of the React is not design: it is the
same in-place editing wiring (`EditableText`, `Collection`, `DocumentSection`, `DescribedEntries`,
`LanguageList`, `CustomSections`, `LinkField`) repeated per template with a different arrangement and
different class names. A new template is therefore a large, error-prone change, and the landing
page's template panels are hand-drawn copies that drift from the real templates
(`docs/marketing-template-previews.md`).

Rendering from a declarative description is an established pattern (page builders, schema-driven
forms, theme systems). Done at build time it keeps everything the current design guarantees: one
definition per template, in-place editing, and a PDF printed by Chromium from the same component.

## What Changes

- **A template description format** (`<id>.template.yaml`): the header (name, headline, which
  contact fields in which order, links), the ordered sections and each one's kind, the entry
  arrangement per section (which fields, in which elements, with which class names), and the root
  class prefix. Design stays in the template's CSS, unchanged.
- **The template compiler** (`tools/template-compiler`, an Nx target `resume-templates:generate`):
  reads each description and writes the template's `Document` and entry components as ordinary,
  checked-in `.tsx` that composes the existing kit — the same components a hand-written template
  uses. Output is deterministic and formatted, so a review diff shows exactly what changed.
- **Drift check:** CI regenerates and fails if any generated file differs from what is committed, or
  if a generated file was edited by hand.
- **Escape hatch:** a template may remain hand-written React. The registry and the conformance suite
  treat both kinds the same; a design the format cannot express is not forced into it.
- **Prototype scope: Harvard only.** Harvard is compiled from a description and must match the
  hand-written component exactly before anything else moves. Other templates migrate only if the
  prototype meets the success criteria, and then only when they are next changed.

## Success criteria (the prototype ships only if all hold)

1. **Identical output:** for the conformance fixtures, the compiled Harvard renders the same DOM as
   today's component, in display and in authoring mode, and the exported PDF is byte-for-byte the
   same text and visually identical.
2. **Editing unchanged:** every editing interaction the conformance suite covers passes unchanged.
3. **Smaller:** the description replaces the hand-written React. _Measured:_ 424 lines of React
   (comments and blank lines excluded) became 115 lines of description — 27%, a 3.7× reduction.
   The original target, "description plus CSS at most a fifth", was mis-set: the CSS is unchanged
   by design, so it could never be met; the decision was taken on the measured reduction.

## Capabilities

### New Capabilities

- `template-compiler`: declarative template descriptions compiled at build time into checked-in
  React components over the shared kit, with a drift check and a hand-written escape hatch.

## Impact

- New: `tools/template-compiler/`, `libs/resume-templates/src/templates/harvard/harvard.template.yaml`,
  generated `HarvardDocument.tsx` / `entries.tsx` (replacing the hand-written ones only when the
  criteria hold), an Nx `generate` target and its CI check.
- `docs/template-contract.md` gains "Declarative templates"; the `template-author` agent learns to
  write a description first and React only when the format cannot express the design.
- Unchanged: `TEMPLATES` in `libs/core`, the registry's shape, the CSS, the export bundle, the
  conformance suite, the PDF pipeline.
- **Follow-up, not in scope:** generating the marketing gallery panels from the same descriptions,
  which would end their documented drift.
- **PII:** none. **Zero LLM spend.**
