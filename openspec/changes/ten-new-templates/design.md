# Design — ten-new-templates

## How the work is split

**Phase A** (done before anyone starts a template) touches every shared file once: the catalog,
the registry, `document.css`, the translations, the miniatures, the static stylesheet build, the
references. Each template gets a minimal description and stylesheet that place every section and
pass `conformance.spec.tsx`, so the whole repository builds and tests green with all ten
registered.

**Phase B** is ten independent pieces of work, one per template, run in parallel. An author edits
ONLY:

- `libs/resume-templates/src/templates/<id>/` — `<id>.template.yaml`, `<id>.css`, a new
  `<id>.spec.tsx`, an optional hand-written sibling component placed by `{ component: … }`, and
  the generated `<Id>Document.tsx` / `entries.tsx` (by running `generate-templates`, never by hand);
- `apps/web/src/features/template/templates/<id>/<Id>Thumb.tsx`, if the miniature needs to change.
  New miniature classes go in a block of `thumbnails.css` named for the template, appended at the
  end of the file — the one shared file phase B may touch, and only by appending;
- its row of `tasks.md`.

Anything else — the catalog entry, translations, kit, compiler, registry — is shared. A phase-B
author who finds the catalog description or an `ats` line untrue of the finished template, or who
needs a format option or a kit piece, stops and reports it rather than editing it: two templates
needing the same option go into the format once (`template-author` rule), not twice in parallel.

## Shared decisions (every phase-B author follows these)

1. **Every section is placed**, even where the reference has none: summary, experience,
   education, skills, achievements, courses, languages, certifications, passions, custom sections,
   and the contact details and links. A section the reference lacks is styled as that design
   would style it — the same heading, the same entry shape. `conformance.spec.tsx` asserts every
   section is a renameable `DocumentSection` with its own rail.
2. **Skills are never a comma-separated run.** Use what the reference draws, minus the comma run:
   - a reference that prints "Category: a, b, c" → `groups: grid` (the kit's invisible table);
   - tags or pills → `groups: tags`, or `groups: bullets` with `tpl-keywords--tags`;
   - bulleted keywords (Split's "Java • Shell • Python") → `groups: bullets` with a kit keyword
     wrapper, each skill its own item.
     Prefer `groups: grid` where the reference prints "Category: a, b, c" (Engineer, Crimson,
     Scholar). `inline` is not used by any of the ten.
3. **Skill bars, charts and ratings are not drawn** (Hipster, Portrait, Alta's "day of my life"):
   the resume holds no value behind them. Skills print as in decision 2, in the slot the bars
   occupied. **Language dots are allowed** (Alta, Hipster) through `LanguageList`'s meter, with
   the level word printed beside it — both asserted by the conformance suite.
4. **Portraits are initials** (`avatar` → `InitialsAvatar`) in the slot and shape the reference
   gives the photograph: Academic's framed square, Alta's disc, Hipster's and Portrait's circles,
   Curve's square. **Logos are not drawn** (Hipster's entry logos).
5. **Icons are CSS masks** (`contact: … icons: true`, `kit/contact-icons.css`, or a mask on a
   pseudo-element), never text: nothing extractable. **One repeated mark per section**, never a
   different picture per entry — nothing in the resume says which picture an entry deserves.
6. **Headings are fields.** A heading whose first letters are coloured (Crimson, Prism) or set in a
   tab (Portrait) uses the format's `headingAccent: <n>` (see "Format options" below): the first
   letters are drawn in `<prefix>__heading-lead` while the heading stays one renameable field and
   extracts whole. Never write heading text of your own, and never paint the letters with a
   gradient clipped to text — its stop is a guess at three letters' width. Prism's per-section
   colour is `:nth-of-type` or a per-section `sectionClass`, not a stored value.
7. **Reading order is document order.** In the two-column designs the column read first is written
   first, and the catalog's first `ats` line says which that is. Split, Prism, Hipster and Portrait
   write the left column first; Alta writes the work history first and its rail second.
8. **Page:** Letter for all ten (non-goal: A4). The A4 references (Crimson, Academic, Alta,
   Hipster, Curve) are measured as proportions of the page width — 1 px of a 1654 px-wide A4
   reference is 0.3703% of the width — and rendered on 8.5in.
9. **Stylesheet contract:** `--tpl-space-unit`, `--tpl-space-margin`, `--tpl-heading-gap`,
   `--tpl-marker` on the root; `var(--tpl-space-height, 0px)` in every section and entry
   `margin-top`; restated margins where they collapse; `--tpl-rail-left/right` on the column
   against the right edge; `--<k>-font | ink | scale | accent | density` declared with defaults.
10. **Non-screening designs stay honest.** Prism, Hipster and Portrait disclose in `ats` that they
    are not built for screening systems; they force their bands and sidebars to print
    (`print-color-adjust: exact`). The marketing gallery never shows them (asserted).

11. **Typefaces.** Each design is drawn in its own face, shipped as a **template face**
    (`libs/resume-templates/src/fonts/`, `README.md` "The template faces"): declared in
    `fonts.css`, fetched only when text is set in it, offered in no picker and absent from
    `DOCUMENT_FONTS`. A template names its face in its `--<k>-font` default, led by the face and
    followed by a stand-in of the same register, so a typeface the candidate picks still replaces
    it — e.g. `--eng-font: 'Latin Modern Roman', Tinos, 'Times New Roman', serif`. Set only the
    weights and styles shipped: anything else is synthesised (`fonts.spec.ts` lists them; adding
    one is a fonts change, not a template change — report it).

    | Template | Face → where                                                                                                                                                                                                                                                                                        |
    | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
    | Crimson  | `'Roboto'` header: first name 300, last name 700, contact row 400, address 400 italic. `'Source Sans 3'` everything else: body 300, quote 400 italic, headings and employer 700, job line and role 400 with `font-variant: small-caps` (true small caps, upright only), place and dates 300 italic. |
    | Engineer | `'Latin Modern Roman'`: name and entry titles 700, body 400, organisation/place/dates 400 italic. Headings `'Latin Modern Roman Caps'` 400 with `font-variant: normal` — its lowercase are the small capitals.                                                                                      |
    | Split    | `'Lato'`: first name 100, last name 300, headings 300 uppercase, body 300 (300 italic), organisation 700 uppercase. `'Raleway'` 500: contact lines, dates/place, and the role with `font-variant: small-caps` (true small caps). Raleway's figures are old-style by default, as in the reference.   |
    | Academic | `'Latin Modern Roman'`: name and body 400, title, contact block and organisation 400 italic, entry title 700.                                                                                                                                                                                       |
    | Alta     | `'Roboto Slab'` 700 for the name and headings (uppercase; no italic shipped). `'Lato'` (catalog 400/400 italic/700) for everything else.                                                                                                                                                            |
    | Prism    | `'Roboto'`: first name 100, last name 400 or 700 (match the reference), headline and body 300, descriptions 300 italic. `'Roboto Condensed'` 700 (catalog) for headings, labels and entry titles.                                                                                                   |
    | Hipster  | `'Raleway'`: first name 300, last name 700, headline and body 400, publication italics 400 italic, titles and sidebar tabs 700, headings and role 400 with `font-variant: small-caps`. Contact lines `'Latin Modern Mono'` 400.                                                                     |
    | Scholar  | `'Latin Modern Roman'`: name and headings 700 italic, entry titles 700, labels/organisation/role/notes 400 italic, values 400.                                                                                                                                                                      |
    | Portrait | `'Clear Sans'` 400 and 400 italic throughout (the reference sets no bold).                                                                                                                                                                                                                          |
    | Curve    | `'Cabin'` 700 for the name, headings and sub-headings; `'Cochineal'` body 400 / 400 italic / 700 with `font-variant-numeric: oldstyle-nums` (and true `small-caps` where the reference has them); contact row `'Inconsolata'` 400.                                                                  |

## Per template

| Id         | Prefix         | Key   | Columns | Written first       | Page of ref. | Supplied face used (scaffold) |
| ---------- | -------------- | ----- | ------- | ------------------- | ------------ | ----------------------------- |
| `crimson`  | `tpl-crimson`  | `crm` | 1       | —                   | A4           | Lato                          |
| `engineer` | `tpl-engineer` | `eng` | 1       | —                   | Letter       | Tinos                         |
| `split`    | `tpl-split`    | `sp`  | 2       | left (education…)   | Letter       | Lato                          |
| `academic` | `tpl-academic` | `ac`  | 1       | —                   | A4           | PT Serif                      |
| `alta`     | `tpl-alta`     | `al`  | 2       | main (work history) | A4           | Lato (+ Bitter for headings)  |
| `prism`    | `tpl-prism`    | `pr`  | 2       | left (label column) | Letter       | TeX Gyre Heros                |
| `hipster`  | `tpl-hipster`  | `hp`  | 2       | left (sidebar)      | A4           | Lato                          |
| `scholar`  | `tpl-scholar`  | `sc`  | 1       | —                   | Letter       | Tinos                         |
| `portrait` | `tpl-portrait` | `pt`  | 2       | left (sidebar)      | Letter       | Arimo                         |
| `curve`    | `tpl-curve`    | `cv`  | 1       | —                   | A4           | EB Garamond                   |

What each reference asks for, beyond the shared decisions:

- **Crimson:** centred name light then bold; a crimson small-caps job line; contact row with icons
  and pipes; section headings with the first three letters crimson and a rule to the margin;
  entries: employer bold left, place crimson italic right, role small caps left, dates grey italic
  right. Skills as `groups: grid`.
- **Engineer:** large serif name centred; one contact line of pipe-separated details; small-capital
  headings over a full-width hairline; entries as four corners (role/dates, organisation italic /
  place italic); dense bullets. Skills as `groups: grid` ("Languages: …" rows).
- **Split:** huge light name (first name lighter than last), contact lines centred, full-width
  hairline; left narrow column (education, links, coursework, skills) and right wide column
  (experience, research, awards, publications), headings large light uppercase grey; entries:
  organisation bold uppercase with role in small caps after a pipe, dates and place on the next
  line.
- **Academic:** name large at left with the title in grey italic; contact block right-aligned in
  italics with icons; the initials in a green-framed square at the top right; section headings
  in green preceded by a thick green bar occupying the date column; entries hang off the date
  column (dates right-aligned in the margin, then bold title, italic organisation).
- **Alta:** heavy slab-serif uppercase name, tagline in dark red, contact icons in a wrapping
  band; initials in a sand-coloured disc at top right; headings heavy uppercase dark red over a
  gold rule; dashed separators between entries; calendar and pin icons before dates and place;
  skills as outlined tags; languages with five dots.
- **Prism:** full-width charcoal band, name light + bold in white, headline light grey; left
  column right-aligned bold labels over details; headings in the body with their first three
  letters in a colour that cycles (cyan, magenta, orange, green); entries with dates at the left,
  bold title, italic description and a grey right-aligned place.
- **Hipster:** charcoal band with the name light + bold and the headline; grey sidebar with the
  initials in a circle and blue label tabs over right-aligned notes; body headings in small
  capitals over a rule; entries on a dated spine (dates at left, a vertical rule, bold title,
  small-caps role · place with a pin, grey description); contact details at the foot of the
  sidebar with round icons.
- **Scholar:** name in large bold italic blue, centred; contact lines centred with italic blue
  labels; headings bold italic blue over a full-width blue rule; entries: bold title left and
  italic organisation right, italic role and dates on the next line, italic notes below.
- **Portrait:** grey sidebar the full height of every page (a column with a background); initials
  in a large circle; name large in blue, headline right-aligned; contact details beside round blue
  icons; "About me" and skills headings in the sidebar with a rule running on; body headings with
  the first three letters reversed out of a rounded tab (blue or grey); entries with dates at the
  left and a right-aligned place.
- **Curve:** name bold sans; contact row with icons in a monospaced face; the initials in a square
  at top right; headings bold sans over a green rule that fades to the right; entries with dates
  at the left, a crimson bookmark marker, bold title, organisation, italic notes. Publications are
  a custom section; the numbered crimson discs are drawn by CSS counters over custom entries.

## Format options (phase A3)

Four designs set the name in two weights (Crimson, Split, Prism, Hipster) and three open their
headings with set-apart letters (Crimson, Prism, Portrait), so both went into the description
format once rather than into templates (`template-author` rule):

- **`{ name: name, split: true }`** — the name is drawn as `<prefix>__name-first` (all but the last
  word) and `<prefix>__name-last` (the last word) with the typed whitespace between; a single word
  is `__name-last` alone.
- **`headingAccent: <n>`** (top level, 1–12) — the first `n` non-space letters of every heading
  the document draws (`DocumentSection`, `DescribedEntries`, `LanguageList`, `CustomSections`,
  panel headings) are in a `<prefix>__heading-lead` span. Document-wide rather than per section:
  a column whose headings are not accented (Portrait's sidebar) leaves the span unstyled.

Both are one mechanism: `EditableText`'s `shape`, a function from the value to the spans it is
drawn as (`kit/textShapes.tsx`: `nameParts`, `leadLetters`). It applies wherever the field's
text is drawn — the read-only page, the picture render and the editor alike, so editing parity
holds — and not inside the contenteditable while the candidate types, where the field is one plain
run in its element's style. Splitting the live field would mean React re-rendering under the caret
(`PlainTextField` writes its text once, by design). A shape only wraps characters in spans and
never adds or drops one, so the field's value, its saved edit, its `textContent` and the PDF's
extracted text are exactly what was typed; a rename of an accented heading is still the ordinary
`set` at `section_headings.<id>`.

Crimson was the first user: it painted its accent with a 1.62em gradient clipped to text and set
the whole name light, and now uses both options (Roboto 300 given names, 700 surname; the first
three letters in `#dc3522`).

## Static stylesheets

`build-static-css.ts` now writes `templates.css` (shared) and `templates/<id>.css` (one per
template), exported as `@cvgs/resume-templates/static.css` and `@cvgs/resume-templates/static/*.css`.
Marketing's `papers.css` imports the shared sheet and the sheets of the templates it shows, and
`render.spec.ts` measures the budget over exactly those and holds the imports to the records.
Phase B's new CSS therefore costs the marketing pages nothing.

## Open questions

1. **Fonts — decided** (decision 11). The faces the designs are drawn in ship as template faces;
   the scaffold's "Supplied face" column above is what phase A used before they existed. Not
   shipped: Friggeri CV's Helvetica Neue (proprietary; Roboto stands in). Exported PDFs embed only
   the faces their text is set in; the export bundle carries every declared face inlined, and
   grew from 1.95 MB to 3.62 MB (`bundle.css`, 2.62 MB gzipped) — half of it because
   `document.css` and `letter.css` each import `fonts.css`, so every face is inlined twice.
2. **A4.** Five references are A4. Supporting A4 means a page size per template in the paginator,
   the canvas, `@page` and the export — its own change.
3. **Overleaf gallery licences.** Simple Hipster CV and Elegant Resume Template state their terms
   on the Overleaf page rather than in a repository; confirm before redistributing the reference
   images outside the repository.
