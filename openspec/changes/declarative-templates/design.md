# Design — declarative-templates

## Build time, checked in — not a runtime interpreter

Two ways to "render from a description": interpret it at runtime with one generic component, or
compile it at build time into ordinary components. Compilation is chosen:

- The output is plain React over the kit, the same thing a person would write, so the editor, the
  paginator, the export bundle and the tests need no change and see no new abstraction.
- Generated `.tsx` is **checked in**: it typechecks with `tsc`, works with every bundler and with
  Vitest without a plugin, and a review diff shows the effect of a description change.
- No runtime cost, and no second rendering path that could disagree with the first.

A Vite plugin that generates modules on the fly was rejected: `tsc` would not see them, and the
export bundle, the web app and the tests would each have to load it.

## The description format

YAML, validated by a Zod schema in the compiler (the project's single source of truth for shapes).
Kept deliberately small, to avoid the "inner platform" failure where a description format grows
into a poor programming language:

```yaml
id: harvard
prefix: tpl-harvard
header:
  name: { tag: h1 }
  headline: { tag: p, optional: true }
  contact: { fields: [location, email, phone], links: inline }
sections:
  - summary: { kind: text, multiline: true }
  - experience:
      kind: entries
      entry:
        head: [company, location]
        sub: [title, dates]
        bullets: true
  - education:
      {
        kind: entries,
        entry: { head: [school, location], sub: [degree, dates] },
      }
  - achievements: { kind: described }
  - skills: { kind: skill-groups, style: inline }
  - courses: { kind: described }
  - languages: { kind: languages }
  - custom: { kind: custom }
```

Anything the format cannot say is a reason to keep that template hand-written, not to add an
option. New options are added only when two or more templates need them.

## Proving parity

The compiled Harvard is introduced **beside** the hand-written one, not over it. A temporary test
renders both with the conformance fixtures, in display and authoring mode, and compares the
serialized DOM; the export pipeline renders both to PDF and compares extracted text and a raster
diff. Only when they are identical does the generated file replace the hand-written one, and the
temporary test is removed.

## Drift

`resume-templates:generate --check` regenerates into memory and fails if the result differs from the
committed files. Each generated file starts with a header saying it is generated and from which
description, so a hand edit is visible and rejected by the check.
