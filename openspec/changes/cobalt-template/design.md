# Design — cobalt-template

## Context

Three templates exist: two single-column, and Meridian, whose two columns are
carried by a dark crown band. The reference supplied for this change is two
columns with no band and no fill anywhere — a cobalt hexagonal crest beside the
name, hairline-underlined headings, a narrow rail on the **left** and the work
history on the right, across two supplied pages.

Two of those facts make this more than a fourth arrangement. The rail being on
the left breaks the sentence #45 wrote about reading order, and it carries
Education, so the reading order is not a formality. And the absence of any fill
means this is the first template in the catalog whose printed appearance does
not depend on a browser setting.

## Goals / Non-Goals

**Goals**

- The reference, to its measured geometry and its sampled palette.
- A reading-order rule that is true of a left-hand rail and still true of
  Meridian.
- A template that prints completely with background graphics disabled, and a
  guarantee that says so and is checked.

**Non-Goals**

- New domain fields, a per-template date format, any LLM change (see proposal).
- New paginator vocabulary. `data-flow`, `data-split` and `data-keep-with-next`
  are used exactly as #45 defined them.
- A divider between the columns. The reference draws none.

## Decisions

### 1. The columns are written in the order they are read

#45 introduced:

> Such a template SHALL write its main column **before** its sidebar in the
> document, so that reading in document order yields the resume in full and then
> the sidebar.

That was true of Meridian and is not statable here. Meridian's main column is
also its left column, so "main first" and "left first" were the same
instruction; Cobalt's rail is on the left, so they point in opposite directions.

Taking "main first" literally would mean writing Experience first and placing it
in the right-hand grid track — with three consequences, none of them good:

- **The extracted text would read the work history before the summary**, and
  would reach the candidate's degrees last, after everything else on the page.
- **Tab order would disagree with the page.** These columns are not static
  text; every field is an editable node. A candidate tabbing out of the name
  would land on the right-hand column, then walk backwards to the left one.
- **The PDF text layer** — which `resume-pdf-export` (#38) produces from this
  same DOM — would carry that order into the exported artifact, where nobody can
  see the discrepancy to explain it.

So the requirement is rewritten to the property that was doing the work all
along: **a structural two-column template writes its columns in the order the
page shows them.** Document order, extracted text, printed text layer and
keyboard order become one order by construction rather than by a rule about
which column is the important one.

Meridian satisfies the rewritten rule with no change: its main column is written
first _and_ is on the left, and its guarantee sentence ("the resume is written
first, so extracted text reads it through before the sidebar") remains a true
statement of its reading order. Its existing test — the main column precedes the
aside in document order — still passes and still means what it meant.

Cobalt's guarantee then states its own order concretely, because "left column
first" tells a candidate nothing about their resume:

> Two columns, written in the order they are read — extracted text runs summary,
> skills and education, then the work history

_Alternative rejected._ Keeping "main first" and mirroring the layout — rail on
the right — would satisfy the old rule and would not be the reference. The
reference is the deliverable.

_What this costs:_ a requirement authored two changes ago is rewritten before it
was archived. That is the cheap moment to do it; the alternative is a spec
sentence that the second instance of its own subject already contradicts.

### 2. Nothing in this template is a background

Executive forces its header band to print. Meridian forces its crown band and
its contact rule. Both are honest — the guarantee says so — but both are
promises about `print-color-adjust`, a hint the browser and the driver may
decline, and when it is declined the failure is not cosmetic: white type on an
unpainted band disappears.

Cobalt makes no such mark. Its inventory is exhaustive and every item is
foreground:

| Mark              | Drawn as                         | Prints as |
| ----------------- | -------------------------------- | --------- |
| Crest             | stroked `<svg>` polygon, no fill | ink       |
| Initials, name    | text                             | ink       |
| Contact block     | text                             | ink       |
| Header hairline   | `border-bottom`                  | ink       |
| Heading underline | `border-bottom`                  | ink       |
| Bullet markers    | `::before { content: '•' }`      | ink       |
| Body, entries     | text                             | ink       |

So the template carries a guarantee the other three cannot:

> No printed band — every mark is foreground ink, so it prints correctly with
> background graphics turned off

This is checkable in the stylesheet rather than by eye: `cobalt.css` declares no
`background` on any element that prints, and no `print-color-adjust` anywhere.
A test asserts both, so the guarantee cannot quietly stop being true when
somebody adds a highlight later.

_What this costs:_ the template gives up the one device that makes a resume look
designed at a glance in a thumbnail rail. The miniature has to earn its
distinctiveness from the crest and the column split instead — see decision 8.

### 3. The crest is a stroked outline, not a filled shape and not an image

The reference's crest is a regular hexagon in cobalt outline, 107 × 93pt, flat
top and bottom, with the initials centred inside. Three ways to draw it:

- **A filled `clip-path` ring** — an outer clipped box in the accent with an
  inner clipped box in white. It is a background, so it needs
  `print-color-adjust`, which is exactly what decision 2 exists to avoid; and it
  paints white over the sheet, which is wrong on a paged canvas where the
  document does not own its own paper (`paged.css`).
- **A raster or an icon font** — refused by the catalog's own guarantees.
- **An inline `<svg>` with a stroked, unfilled polygon.** A stroke is
  foreground: it prints whether or not the browser paints backgrounds. It is
  vector, so it is exact at any `--c-scale` and at print resolution. It carries
  no text, so it changes nothing a parser extracts.

The third. It is `aria-hidden` and has no accessible name, and the initials are
**real HTML text centred over it**, not `<text>` inside the SVG — so the
monogram is selectable, extractable, and set in the same display face as the
name.

Like Meridian's, the initials are **derived from the name and not separately
editable**: a monogram that can disagree with the name printed beside it is a
defect waiting to be shipped.

### 4. Two typefaces: the display face is the template's, the body face is the candidate's

Same split as Meridian, for the same reason. `--c-font` — the candidate's choice
from `DOCUMENT_FONTS` — sets the body, the entries, the bullets and the rail.
`--c-display` is the template's own serif stack and sets the initials, the name
and every section heading, because the serif-over-sans pairing **is** the
design: rendering the headings in Calibri does not produce a differently-fonted
Cobalt, it produces a different template.

The stack is a system stack from the same family of choices as
`DOCUMENT_FONTS` — nothing to download, metrically common, extracts cleanly — so
choosing this template cannot break the guarantee the font catalog exists to
keep.

**Which stack, and why not Georgia.** Found by measuring rather than by taste,
and it cost the first render. The reference sets "Professional Summary" **148pt
wide at an 11pt cap** — a width-per-cap of **13.45**, narrower than any face a
system stack can reach on either platform:

| Face            | Width per cap | "Professional Summary" at an 11pt cap |
| --------------- | ------------- | ------------------------------------- |
| _the reference_ | **13.45**     | **148pt**                             |
| Cambria         | 14.32         | 157pt                                 |
| Times New Roman | 14.61         | 161pt                                 |
| Palatino        | 15.17         | 167pt                                 |
| Iowan Old Style | 15.43         | 170pt                                 |
| Georgia         | 16.97         | 187pt                                 |

The rail is **160pt**. Georgia — the obvious first choice, and Meridian's
fallback — overruns it by 27pt, so the first render wrapped that heading onto two
lines and carried the error down the whole rail. The stack is therefore
`Cambria, 'Times New Roman', Times, serif`: the two narrowest available, so the
heading fits the rail whichever one a machine has, and **Georgia is deliberately
excluded** rather than left at the end where a machine missing the first two
would silently produce the broken layout.

Since no system face is as narrow as the reference's, one of cap height and
width has to give. The heading is set at **15.5pt**, which reproduces the
reference's **width** (149.9pt against 148pt) and lands the cap 7% short (10.26pt
against 11pt) — width is what determines whether the rail's rhythm survives, and
a cap height nobody can measure against the original is the cheaper thing to
lose.

### 5. Sections the reference shows and `ResumeObject` does not have

Settled in #32, re-stated in #45, and not reopened here:

- **A location per experience and education entry** is not in the schema. The
  reference prints `Senior Software Engineer | New York, USA` and, in the rail,
  a `Madrid , Spain` line under the school. Both are omitted: the meta line is
  the title and the dates, and the education entry is degree, school, then
  field and date.
- **Languages** are read from the `skills` group whose category names them, and
  that group is kept out of the rail's technical skills so it is not printed
  twice.
- **Locations** is a section the reference prints in the main column carrying
  the same value as the contact block. Rendered from `contact.location` — one
  field, printed twice, never two values that can disagree.

### 6. The dates sit at a fixed gap in the meta line, not against the right margin

Measured across every entry on the reference's first page, the gap between the
end of the meta text and the start of the dates is **25pt, constant**, and the
dates do **not** reach the right margin — one entry's end at 503pt against a
column that ends at 568pt. On the second page an entry with a long location
wrapped, taking the gap and the dates onto a second line together.

So the dates are inline text set apart by a fixed gap, not a right-aligned
element. That distinction matters once the location is dropped (decision 5):
right-aligning would strand the dates at the far edge of a mostly empty line,
which is a layout the reference never produces. Cobalt's meta line is the title
in italic, a 25pt gap, then `start - end`, wrapping as one run.

### 7. Geometry is measured, not estimated

Both supplied pages render an 8.5in page at 611px — one CSS pixel to one point —
so a measurement in pixels is a measurement in points. Every number below was
read off the images by scanning them, not judged by eye.

**Page**

| Element                     | Measured             |
| --------------------------- | -------------------- |
| Horizontal margin           | 50pt                 |
| Text width                  | 512pt                |
| Rail / gutter / main column | 160pt / 40pt / 312pt |

**Header**

| Element                       | Measured                                               |
| ----------------------------- | ------------------------------------------------------ |
| Crest                         | regular hexagon, flat top and bottom, 107 × 93pt       |
| Crest stroke                  | 1.5pt, accent                                          |
| Crest to the name             | 16pt                                                   |
| Name                          | display serif, bold, accent; cap height 25pt           |
| Name leading                  | 34pt baseline to baseline, over two lines              |
| Contact block                 | right-aligned to the right margin; 10pt on a 20pt line |
| Header hairline               | 2pt of `#e9e9e9`, the full 512pt, 26pt below the crest |
| Hairline to the first heading | 26pt                                                   |

**Body**

| Element                         | Measured                                      |
| ------------------------------- | --------------------------------------------- |
| Section heading                 | display serif, accent; cap height 11pt        |
| Heading baseline to its rule    | 8pt                                           |
| Heading rule                    | 2pt of `#e9e9e9`, the width of its own column |
| Rule to the first line under it | 11pt                                          |
| Body                            | 9pt over a 14pt line, `#252525`               |
| Bullet marker                   | 3pt, 2pt in from the column edge              |
| Bullet text                     | 12pt in, hanging indent                       |
| Between two bullets             | nothing — a 14pt line, as a wrapped one       |
| Company to the meta line        | 16pt, ink to ink                              |
| Meta line to the first bullet   | 17pt, ink to ink                              |
| Between two entries             | 20pt, ink to ink                              |
| Between two sections            | 22pt, ink to ink                              |

**Palette**

| Ink                    | Sampled   |
| ---------------------- | --------- |
| Crest, name, headings  | `#1f58bc` |
| Every word of the body | `#252525` |
| Every rule             | `#e9e9e9` |

Written as multipliers on `--c-scale`, like the three templates before it, so
the size control preserves the relationships rather than breaking them.

**What the built document actually measures.** Verified in Chrome by probing
baselines and glyph ink — the same metric the reference scan produced, not
element boxes, which sit above the ink by a half-leading and would have made
every rhythm look correct while none of it was:

| Metric                               | Reference      | Built          |
| ------------------------------------ | -------------- | -------------- |
| Margins, text width                  | 50 / 512       | 50 / 512       |
| Rail / gutter / main                 | 160 / 40 / 312 | 160 / 40 / 312 |
| Crest, and crest top → header rule   | 107 × 93, 118  | 107 × 93, 118  |
| Header rule → first heading ink      | 27             | 26.87          |
| Heading ink → its rule               | 18             | 17.54          |
| Heading rule → first body ink        | 10             | 10.04          |
| Body line pitch                      | 14             | 14             |
| Entry pitch (baseline to baseline)   | 30             | 29.99          |
| Section pitch (baseline to baseline) | 34             | 33.87          |
| Employer → meta, meta → first bullet | 14 / 17        | 14 / 17        |
| Dates gap                            | 25             | 25             |
| Contact line pitch, name line pitch  | 20 / 34        | 20 / 34        |
| Initials cap height                  | 25             | 25.06          |
| Name ascender height                 | 25             | 24.4           |
| Heading cap height                   | 11             | 10.26          |

Every row but the last two is within a point. The heading's cap is the face
trade-off recorded in decision 4. Four numbers were **wrong on the first render
and corrected against the measurement rather than adjusted until they looked
right**: the header's padding (26 → 25pt, which was putting the hairline a point
low), the body's top padding (23.5 → 22pt), the heading's bottom margin
(8.5 → 6.5pt), and the section gap (20 → 16.5pt, which was 3.4pt too open).

**The name's line break is not the reference's, and is not forced.** The
reference breaks `Starlin / Gil Cruz`; the same geometry with an available system
face breaks `Starlin Gil / Cruz`. `name` is one domain field, and splitting it to
control a wrap point would make the overlay template-specific — which is the one
thing `template-editing` forbids. The break is left to the text.

**The one number that is not the reference's.** The supplied images are scroll
captures, so their vertical page boundaries are not visible and the top margin
cannot be read off them. The template therefore uses the canvas's own vertical
text box — 36pt, the `PAGE_MARGIN` in `pagination.ts` that every template
already shares. This is not a cosmetic choice: the paginator places pushed
content on later sheets at exactly that offset, so a template with a vertical
margin of its own would give page 2 a different top margin from page 1. The
horizontal margin is the measured 50pt. Asymmetric, deliberately, and recorded
here so it is not "corrected" later.

### 8. No new paginator vocabulary — which is the point

Cobalt marks each column `data-flow`, marks its headings `data-keep-with-next`,
and marks the rail's skills list and its links list `data-split`. That is the
whole of its interaction with pagination, and all three attributes exist.

- The rail's skill list is one field, therefore one Craft node, therefore one
  block — and on the reference it is 56 items, taller than a sheet. `data-split`
  is what lets it break between two skills instead of running across the gap,
  and #45's fix to `keepWithNext` is what stops "Technical Skills" being pushed
  to a fresh sheet in front of a block that fits on no sheet.
- Education entries are separate blocks in the rail, so a degree is never split
  from its school.
- The header and its hairline are the only blocks in the **root** flow, and they
  are the first two on the page. #45's design records that a root-flow push does
  not propagate into the column flows; as in Meridian, nothing in this template
  can reach that case.

That this template needed nothing new is evidence about #45 rather than about
this change, so it is asserted rather than assumed: task 5.3 requires the diff
to touch neither `pagination.ts` nor `PagedSheet.tsx`.

### 9. "Which group is Languages" becomes one definition

`isLanguages` is currently a private function inside `MeridianDocument.tsx`, and
both templates' specs require the same behaviour: the group naming the languages
is rendered once, in the languages section, and not again among the technical
skills. Two copies of that predicate would be two answers to a question the
specs state once, and they would drift the first time somebody handles
`Spoken Languages`.

It moves to `templates/skills.ts` and both templates import it. Meridian's
behaviour is unchanged and its existing tests hold it there — the refactor is
covered by tests written before it.

### 10. Accent and density are adopted at birth, not retrofitted

`document-styling` (#36) puts `accent` and `density` on `DocumentStyleSchema`
and requires that a template resolve them through its own stylesheet, with the
template's own values as the default. Its web-side tasks are still open, and
because #36 is ordered before this change it names only the templates that
existed when it was written — it cannot wire one that does not yet exist.

So `cobalt.css` defines `--c-accent` and `--c-density` from the start, with
`#1f58bc` and the template's own rhythm as defaults, and `CobaltDocument`
resolves them from the document style when it carries them. If #36's web tasks
land first, Cobalt already matches the pattern; if they land after, Cobalt
behaves identically and needs no retrofit. Either way #36's
every-reachable-combination check (its task 4.1) gains a fourth template rather
than a fourth exception.

## Risks / Trade-offs

- **A left rail that carries Education is a genuine extraction risk**, larger
  than Meridian's keyword rail. Contained by decision 1 — document order is the
  page's order, so an in-order parser reads the degrees third rather than last —
  and disclosed in the template's guarantees, which state the extraction order
  concretely.
- **`#e9e9e9` rules are faint on paper.** The reference's own value; accepted
  and recorded rather than silently darkened. The rules separate sections that
  are already separated by an accent-coloured heading, so nothing is lost if a
  printer drops them.
- **A decorative SVG in a catalog that promises no meaningful images.** The
  crest carries no text and no information; the initials over it are real text.
  Held by test: no accessible name, and the extracted text of the document is
  the same with the crest as without it.
- **The requirement rewritten in decision 1 belongs to an unarchived change.**
  Meridian's delta and this one both address it, so the two must be read
  together until #45 is archived. Kept safe by the rewritten text being a strict
  generalisation that Meridian's renderer already satisfies — there is no state
  in which one is applied and the other is violated.

## Migration Plan

None. A new catalog entry and a new renderer; nothing stored changes shape, and
a resume already using another template is untouched. `TemplateIdSchema` gains a
member, which is additive: every stored `template_id` still parses.

## Open Questions

None.
