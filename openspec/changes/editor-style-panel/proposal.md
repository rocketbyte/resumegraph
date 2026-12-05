# editor-style-panel

## Why

The editor's Style tab offers a font, a size, six colours, three spacings and an accent, then ends
in a long paragraph about authoring and an "Add section" control that changes the resume's
structure rather than its look. People who write documents expect the controls a word processor
gives them: letter spacing, line height, a heading typeface and casing, more colours, and italic,
underline and a size step on a line. And adding a section belongs where the section will appear.

## What Changes

- **New bounded style presets** (from `@resumekit/schema`, applied by every template through
  resumekit's shared typography layer): letter spacing (Tight, Wide), line height (Compact,
  Relaxed, Airy), a heading typeface from the same vetted fonts, heading case (As written,
  Uppercase, Small caps) and heading weight (Regular, Bold). Each is absent until chosen, so a
  document that chooses none renders exactly as its template defines it.
- **A wider palette**: fourteen document inks instead of six, each at least 4.5:1 against white.
- **Sizes by role**: the name, the section headings and the body text each get a bounded size,
  besides the overall scale.
- **About thirty typefaces**, in a searchable list grouped by kind: the ten offered today, four
  faces the templates already ship, and fifteen popular open (SIL OFL) families, each shipped in
  regular, italic, bold and bold italic.
- **Twelve themes** instead of four, shown as cards with their typeface and colours.
- **More per-line formatting**: italic, underline and one step smaller or larger, beside bold,
  alignment and colour, still applied to a whole field and never to words within it.
- **The Style tab, rebuilt**: the selected line's tools pinned on top, then collapsible sections —
  Theme, Typography, Size, Spacing, Colors, Document — each showing its current value in its
  header. Colours are chosen in a colour selector; the authoring paragraph and the template note
  are removed.
- **"Add section" moves into the document**: a button after the last page adds a section there.
  The rail keeps only controls that govern how the document looks.

## Non-goals

- Free colour pickers, free numeric sizes or uploaded fonts. The template-editing rule that every
  style is a bounded, curated choice stays.
- Changing a template's own design. Templates still own their geometry and defaults.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `template-editing`: the document style gains bounded typographic presets and a wider palette; a
  field gains italic, underline and a size step; structural actions leave the rail.

## Impact

- Depends on a resumekit release carrying the presets (`@resumekit/schema` and `@resumekit/react`,
  rocketbyte/resumekit `feat/document-typography`), pinned in `pnpm-workspace.yaml`.
- `apps/web`: `ControlRail`, `controls`, `DocumentWorkbench`, the i18n catalog names and messages.
- No API, store or model change: the presentation overlay is validated by the same schemas, which
  now accept the new optional fields. Older documents parse unchanged.
- **PII:** none. Style and formatting are presentation, not resume text.
