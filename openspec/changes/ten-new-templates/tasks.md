# Tasks — ten-new-templates

Phase A is shared scaffolding; phase B is one section per template, each done by one author who
edits only that template's folder, its miniature and its own row here (see design, "How the work
is split").

## 1. Phase A — registration and scaffolding

- [x] 1.1 `libs/core`: ten catalog entries — name, description, `page: 'letter'`, `columns`,
      `ats` (Prism, Hipster and Portrait disclose they are not built for screening)
- [x] 1.2 `libs/resume-templates`: ten folders with a minimal description and stylesheet,
      generated; `registry.ts`; `document.css`
- [x] 1.3 `apps/web`: descriptions and new `ats` lines in `messages/en.json` and `es.json`,
      `core-text.ts`, ten miniatures in `thumbnails.ts` / `thumbnails.css`
- [x] 1.4 `libs/resume-templates` + `apps/marketing`: static stylesheet split per template;
      `papers.css` links the shown templates only; `render.spec.ts` follows the records and keeps
      non-screening designs out of the gallery
- [x] 1.5 `docs/`: ten reference images, origins and licences, the marketing guide
- [x] 1.6 `pnpm nx run-many -t test,typecheck,lint -p core resume-templates web marketing`,
      `tsc -b apps/web/tsconfig.spec.json`, `check-templates`, `nx format:check`
- [x] 1.7 `libs/resume-templates/src/fonts`: the template faces (design, decision 11) — cut from
      upstream, licences, `fonts.css`, `fonts.spec.ts`, `README.md`; each confirmed to load in the
      gallery and to be fetched only when set
- [x] 1.8 Format (A3): `{ name: …, split: true }` and `headingAccent: <n>` in the compiler
      (schema, emitter, `compiler.spec.ts`), `kit/textShapes.tsx` through `EditableText`'s
      `shape` (`textShapes.spec.tsx`: reading, editing parity, extracted text),
      `docs/template-contract.md`; Crimson moved onto both, every other template regenerated
      unchanged

## 2. Crimson (`crimson`, `tpl-crimson`) — `libs/resume-templates`

- [x] 2.1 Description: centred light-then-bold name, crimson job line, icon contact row, headings
      with crimson opening letters and a rule to the margin, four-corner entries
- [x] 2.2 Stylesheet measured from `docs/template-references/crimson.png`; skills `groups: grid`
- [x] 2.3 `crimson.spec.tsx`: appearance and `ats` claims
- [x] 2.4 Looked at in the gallery and the editor: rails, space drag, reference match

## 3. Engineer (`engineer`, `tpl-engineer`) — `libs/resume-templates`

- [x] 3.1 Description: centred serif name, one contact line, small-capital ruled headings,
      four-corner entries, dense bullets
- [x] 3.2 Stylesheet measured from `docs/template-references/engineer.png`; skills `groups: grid`
- [x] 3.3 `engineer.spec.tsx`: appearance and `ats` claims
- [x] 3.4 Looked at in the gallery and the editor: rails, space drag, reference match

## 4. Split (`split`, `tpl-split`) — `libs/resume-templates`

- [x] 4.1 Description: oversized light name, hairline, narrow left column written first, large
      light uppercase headings, organisation | role entries
- [x] 4.2 Stylesheet measured from `docs/template-references/split.png`; skills as keyword units
- [x] 4.3 `split.spec.tsx`: appearance, reading order and `ats` claims
- [x] 4.4 Looked at in the gallery and the editor: rails in the right margin for the right
      column, space drag, reference match

## 5. Academic (`academic`, `tpl-academic`) — `libs/resume-templates`

- [x] 5.1 Description: name and italic title left, right-aligned contact block, initials in a
      framed square, green-barred headings, entries hung off a date margin
- [x] 5.2 Stylesheet measured from `docs/template-references/academic.png` (A4, in proportion)
- [x] 5.3 `academic.spec.tsx`: appearance and `ats` claims (dates extract first)
- [x] 5.4 Looked at in the gallery and the editor: rails, space drag, reference match

## 6. Alta (`alta`, `tpl-alta`) — `libs/resume-templates`

- [x] 6.1 Description: heavy slab name, red tagline, icon contact band, initials disc, gold-ruled
      headings, work history first beside the rail, dashed separators
- [x] 6.2 Stylesheet measured from `docs/template-references/alta.png`; skills as outlined tags;
      languages with dots; no chart
- [x] 6.3 `alta.spec.tsx`: appearance, reading order and `ats` claims
- [x] 6.4 Looked at in the gallery and the editor: rails, space drag, reference match

## 7. Prism (`prism`, `tpl-prism`) — `libs/resume-templates`

- [x] 7.1 Description: charcoal band with light + bold name, right-aligned label column written
      first, headings with cycling coloured opening letters, dated entries
- [x] 7.2 Stylesheet measured from `docs/template-references/prism.png`; band forced to print
- [x] 7.3 `prism.spec.tsx`: appearance, reading order and `ats` claims
- [x] 7.4 Looked at in the gallery and the editor: rails, space drag, reference match

## 8. Hipster (`hipster`, `tpl-hipster`) — `libs/resume-templates`

- [x] 8.1 Description: charcoal name band, grey sidebar written first with initials circle and
      label tabs, small-capital ruled headings, dated spine entries
- [x] 8.2 Stylesheet measured from `docs/template-references/hipster.png`; band and sidebar
      forced to print; no skill bars, no logos
- [x] 8.3 `hipster.spec.tsx`: appearance, reading order and `ats` claims
- [x] 8.4 Looked at in the gallery and the editor: rails, space drag, reference match

## 9. Scholar (`scholar`, `tpl-scholar`) — `libs/resume-templates`

- [x] 9.1 Description: centred bold italic blue name, centred contact block without icons, italic
      blue ruled headings, entries with title and dates on one line, italic role and place below
- [x] 9.2 Stylesheet measured from `docs/template-references/scholar.png`; skills `groups: grid`
- [x] 9.3 `scholar.spec.tsx`: appearance and `ats` claims
- [x] 9.4 Looked at in the gallery and the editor: rails, space drag, reference match

## 10. Portrait (`portrait`, `tpl-portrait`) — `libs/resume-templates`

- [x] 10.1 Description: full-height grey sidebar written first with initials circle, blue name,
      round contact icons, summary and skills; body headings with tabbed opening letters
- [x] 10.2 Stylesheet measured from `docs/template-references/portrait.png`; sidebar a column
      with a background, forced to print; no skill bars
- [x] 10.3 `portrait.spec.tsx`: appearance, reading order and `ats` claims
- [x] 10.4 Looked at in the gallery and the editor: rails, space drag, reference match

## 11. Curve (`curve`, `tpl-curve`) — `libs/resume-templates`

- [x] 11.1 Description: bold sans name, icon contact row, initials square, headings over a fading
      green rule, entries hung off dates with a crimson marker; custom sections numbered
- [x] 11.2 Stylesheet measured from `docs/template-references/curve.png` (A4, in proportion)
- [x] 11.3 `curve.spec.tsx`: appearance and `ats` claims
- [x] 11.4 Looked at in the gallery and the editor: rails, space drag, reference match

## 12. Close

- [x] 12.1 Every phase-B section checked; `check-templates` reports every template up to date
- [x] 12.2 `pnpm nx run-many -t test,typecheck,lint -p core resume-templates web marketing`,
      `nx format:check`
- [x] 12.3 The catalog descriptions and `ats` lines re-read against the finished templates

## 13. Final pass

- [x] 13.1 Split takes the two-weight name (`{ name: name, split: true }`) and a short `links`
      panel heading ("Links" / "Enlaces") in place of "Websites, Portfolios, Profiles"
- [x] 13.2 Academic's date column widened so `YYYY-MM – YYYY-MM` stays on one line; Engineer's
      language level printed at body size (`--tpl-language-level-size: 1em`)
- [x] 13.3 Catalog: the five templates set in bundled template faces claim "Real selectable text,
      set in typefaces embedded in the file" (`tpl_ats_43`, en + es); Engineer's and Scholar's
      descriptions corrected to what the templates draw
- [x] 13.4 Export bundle: `letter/letter.css` no longer re-imports `fonts.css`, so every face is
      inlined once (73 data URIs, 3.65 MB → 1.93 MB); `docs/pdf-export.md` updated
