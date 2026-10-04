# template-skill-tags

## Why

Timeline, Stylish, Creative, Double Column and Double Column with Logos print skills as their
Enhancv references do not: one skill per full-width line over a rule that crosses the whole column
(Timeline, Double Column), or a box around each skill (Stylish, Creative, Double Column with
Logos). Every one of those references draws the same thing instead — each skill is a word with a
little space either side, standing on a short grey rule exactly as wide as itself, several to a
row with a gap between them. Stylish also prints each group's category as a blue subheading above
its tags. The candidate looking at their skills sees a list or a set of boxes where the design
shows a row of underlined tags.

## What Changes

- A shared kit variant, `tpl-keywords--tags` (`kit/keywords.css`): every skill of the section in
  one wrapping run, each its own list item standing on a rule of its own width. A template tunes
  it only through custom properties (size, weight, ink, rule colour and thickness, padding, gaps).
- A format option, `groups: tags` (`src/compiler/`, `kit/TagSkillGroup.tsx`): each group an
  entry of the collection — rail, space, move, remove — with its category as an editable
  subheading over its own run of tags. For a design that labels its groups, as Stylish's does.
- Stylish moves to `groups: tags`; Timeline, Creative, Double Column and Double Column with Logos
  keep `groups: bullets` and draw it as one run of tags with no labels, as their references do.
- The geometry of each is measured from the 200 dpi originals: a 0.75pt `#aaaaaa` rule, about
  0.6em of padding either side, about 0.75em between tags.

## Capabilities

### Modified Capabilities

- `template-compiler`: skills groups can be described as labelled tags.
- `template-rendering`: skills print as underlined tags in the five templates.

## Non-goals

- The five templates' type, palette and the column their skills sit in are left as they are;
  only the skills section's drawing changes.
- Templates without labels do not print a group's category: their references show none. The
  category is kept in the resume, carried to every other template, and printed and edited in the
  templates that label groups.

## Impact

- `libs/resume-templates`: `src/kit/keywords.css`, `src/kit/TagSkillGroup.tsx`,
  `src/kit/skill-tags.css`, `src/document.css`, `src/compiler/` (schema, emitter, compiler test),
  the five templates' descriptions, stylesheets and generated `.tsx`.
- `docs/template-contract.md`: the new option and variant, and their custom properties.
- `apps/marketing`: the pruned template CSS changes by the new rules; no code change.
- **PII:** none; rendering only. **Zero LLM spend.**
