# template-editing-parity

## Why

Harvard is the only template where every editing control works:

- **Section rails are Harvard-only.** Executive, Meridian and Cobalt draw their sections with no
  rail, so the space above a section cannot be changed in them.
- **Entry gaps are stored but not drawn.** In the other three templates, the entry space control
  records a value, but their stylesheets never add `--tpl-space-height` to a margin. The drag
  therefore moves nothing.
- **Skills cannot be added.** Only Harvard renders skills as a collection. Elsewhere a section
  with none offers nothing, so a candidate cannot add their first skill.
- **Empty contact fields are hidden while editing.** Only Harvard shows empty contact fields during
  authoring, so a missing phone number cannot be added in the other three.

Each template reached its capabilities by copying Harvard's code by hand, and copies drift. A new
template would start behind again.

## What Changes

- **A shared template kit** (`libs/resume-templates/src/kit/`) holds what every template was
  copying:
  - `DocumentSection`: a named section with its gap and rail.
  - `documentStyle(prefix, style)`.
  - `contactLines`.
  - `monogram`.
  - `BulletSkillGroup`.
- All four templates render their named sections through `DocumentSection`, their skills through
  a collection, and their contact fields through `contactLines`.
  - A template that prints the category (Harvard) draws each group as a container with its own
    rail. One that prints a flat list does not: the group is storage, not something on the page,
    so the skills themselves are the editable things and an empty section's add mints a group
    with no category.
- The Executive, Meridian and Cobalt stylesheets add the recorded space to their section and entry
  margins.
  - Where a first entry's margin collapses with its heading's, the heading's margin is restated, so
    the gap adds to it rather than being lost inside it.
  - With no space recorded, every template lays out exactly as before.
- **Rails for a right-hand column stand in the right margin.** Such a column sets
  `--tpl-rail-left` / `--tpl-rail-right`, and the paged flow's bleed covers both sides.
- **A conformance spec runs over the registry.** It holds every registered template, including
  future ones, to the contract.
- **A `template-author` agent** carries the contract, so a new template is built on the kit from
  the start.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `template-editing`: every template offers the same editing controls.

## Impact

- `libs/resume-templates`: new `kit/` and `templates/conformance.spec.tsx`. The four template
  documents and three stylesheets change; `rail.css` and `paged.css` gain the right-hand side.
- `.claude/agents/template-author.md` and `docs/template-contract.md`.
- No data, API or PII change. **Zero LLM spend.**
