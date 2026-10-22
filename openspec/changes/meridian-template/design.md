# Design — meridian-template

## Context

Two templates exist and both are a single column. The reference supplied for
this change is not: it is a crown band over a body divided by a full-height
hairline, main column left, keyword rail right. Building it truthfully means
answering two questions the previous templates never had to — what the catalog
is allowed to claim about a real two-column page, and how a paginator built for
one flow measures two.

## Goals / Non-Goals

**Goals**

- The reference, to its measured geometry and its sampled palette.
- Honest ATS guarantees for a layout that is genuinely two columns.
- A paginator that breaks each column by its own content, with the
  single-column templates measured by the same code they are measured by today.

**Non-Goals**

- New domain fields, a per-template date format, any LLM change (see proposal).
- A second renderer, a second paginator, or a template-specific branch anywhere
  in the shared editor.

## Decisions

### 1. The guarantees say "two columns", because it is two columns

Executive could write _"skills in visual columns over a single list — extracted
text stays linear"_ and have every word be true: its columns are CSS `columns`
over one `<ul>`, so the DOM order and the extracted order are the same order.

Meridian's columns are grid tracks holding different sections. Nothing about
that arrangement is linear, and the phrasing that made Executive safe would be a
lie here. So the guarantee states the arrangement and its consequence:

> Two columns — the main resume is written first, so extracted text reads it
> through before the sidebar

That is verifiable in code (a test asserts the main column precedes the aside in
the DOM), it is what a parser reading in document order actually gets, and it
tells a candidate the thing they need in order to choose. The alternative —
quietly reusing the single-column phrasing — would put the product's central
claim behind a sentence somebody typed, which is exactly what `TEMPLATES` is
structured to prevent.

_What this costs:_ the rail shows one template whose reassurance panel reads
differently from the other two. That is the point. A chooser in which every
option makes the same promise is not a chooser.

### 2. Pagination becomes per-flow, not per-document

`PagedSheet` measures every `[data-block]`, then walks them in document order
carrying one running `shift`: "pushing a block down by `p` shifts everything
after it by exactly `p`". For one column that is not an approximation, it is the
definition of block flow.

For two columns it is false in both directions. A push in the main column does
not move the sidebar, so every sidebar block would be measured against a
position it never occupied; and because the aside follows the main column in the
DOM, it would inherit the entire accumulated offset of a column it is beside.
The sidebar would be pushed off the sheet on the first break.

The fix is to stop assuming one flow. A block's **flow** is its nearest
`[data-flow]` ancestor, or the document root when it has none. Each flow carries
its own `shift` and its own `sheet` counter; `data-keep-with-next` looks at the
next block **in the same flow**; the sheet count is the deepest sheet any flow
reaches.

Two properties make this safe to land under the existing templates:

- **A document with no `[data-flow]` element is exactly one flow.** Every block
  resolves to the root, so the per-flow map holds a single entry and the
  arithmetic is the single running offset that is there today. Harvard and
  Executive are not measured by a new code path; they are measured by the same
  one, with the map degenerate.
- **The correction loop is untouched.** It measures each pushed block's residual
  against its own target and is already per-block, so it neither knows nor needs
  to know which column a block is in.

_Alternatives rejected._ Rendering each column into its own `PagedSheet` would
give two independent page counts and two sets of sheets for one document.
Giving Meridian a bespoke paginator would mean the property "where a page ends
on screen is where it ends on paper" is proven for two templates and asserted
for the third.

_What this costs:_ a flow's pushes shift only that flow, so a block in the root
flow that is pushed does not move the columns below it. Nothing in this template
can hit that — the crown band and the contact rule are the only root-flow blocks
and they are the first two on the page — and the alternative, propagating
offsets down a tree of flows, is a model for a page structure no template has.

### 2b. A keyword rail is a list, not a paragraph — so it breaks like one

Two defects showed up the first time the template was opened in the real editor,
and neither was visible in the static render that had been checked before it.
Both come from the same wrong assumption: that a `[data-block]` is always
something that can be placed on a page.

**A heading held against a block that fits nowhere.** `keepWithNext` measured a
heading together with the whole of the block after it. The rail's skills are one
field and therefore one list and therefore one block — fifty-odd items, taller
than the paper. So the heading always overflowed, was always pushed to a fresh
sheet, and the sheet it came from was left blank while the list overran anyway.
A heading is now held only against a block that could fit on a sheet at all;
holding it against one that cannot buys nothing and costs a page.

**A list that could not break.** With the heading fixed the list still ran across
the boundary, because a block moves whole or not at all. An experience entry
should move whole — it belongs with its own bullets — but a keyword rail should
break between two skills, exactly as a list does on paper. A container may now
mark itself `data-split`, and its list items become the blocks instead of the
container.

`data-split` and not "split everything with an `li` in it": the distinction is
the point. Harvard's and Executive's bullets sit inside entries that are already
blocks, and splitting those would let a page break land between a role and its
first bullet — the thing `keep-with-next` exists to prevent.

_What this costs:_ a second attribute in the paginator's vocabulary. The
alternative was for the template to chunk the rail into several lists, which
would mean several Craft nodes over slices of one array — and the overlay
addresses `skills.0.items` as one field, so that is not a layout decision but a
corruption of the domain path.

### 3. The hairline is the aside's border, and it crosses the sheet gap

The divider runs the full height of the body, past where the sidebar's own
content stops. That is a grid row's height, so the honest way to draw it is
`border-left` on a stretched grid item — one line, no measurement, correct at
any content length, and correct on paper.

On screen the canvas draws a 28px gap between sheets and the flow is continuous
over it, so the hairline crosses that gap. This was first recorded here as an
accepted artifact, on the strength of a static render. Seen in the editor it is
not acceptable: the line stitches the two sheets together and reads as though the
page boundary is not real.

The fix is not to redraw the line. It is that **nothing should be visible in the
gutter, because the gutter is not part of any page** — which is a fact about the
paged canvas, not about this template, and the same rule covers any future
content that spans a boundary.

A **mask** rather than a strip painted over the flow, because the canvas behind
it is `--color-surface-2` in the editor and the page background in the
saved-resume view: a cover that has to match a background is a cover that is
wrong in one of the two places. The mask repeats on `--page-h` and `--page-gap`,
the same two properties the sheets are positioned with, so the holes cannot drift
from the gaps; it is removed in print, where there is no gap and a mask would cut
the document.

_What this costs:_ a mask promotes the flow to a composited layer, and the flow
is what the candidate types into. So it is applied only when the document
actually has a boundary (`[data-multipage]`) — a one-page resume, which is what
the product tells people to aim for, carries none. `editor-performance` (#34)
owns measuring whether the multi-page case is worth more than that.

### 4. Two typefaces: the display face is the template's, the body face is the candidate's

The reference sets the name and every section heading in a serif small-capital
face, and the body in a sans. Both templates before this one apply the chosen
document font to everything.

Meridian keeps the split. `--m-font` — the candidate's choice from
`DOCUMENT_FONTS` — sets the body, the entries, the bullets and the rail.
`--m-display` is the template's own serif stack and sets the name and the
headings, because that pairing **is** the design: rendering the display type in
Calibri does not produce a Meridian resume with a different font, it produces a
different template.

The stack is a system stack from the same family of choices as
`DOCUMENT_FONTS` — no download, metrically common, extracts cleanly — so
choosing this template cannot break the guarantee the font catalog exists to
keep.

_What this costs:_ the typeface control moves less of this template than it
moves of the other two, and the rail's description says so.

### 5. Sections that the reference shows and `ResumeObject` does not have

Settled in #32 and re-stated here rather than re-decided:

- **A location per experience and education entry** is not in the schema. The
  entry renders company (or school) alone.
- **Languages** are read from the `skills` group whose category names them, and
  that group is kept out of the sidebar's technical rail so it is not printed
  twice.

Both would otherwise mean changing the writer's structured output, which is an
LLM-contract change with prompt and cost consequences and belongs to
`domain-model`.

### 6. Geometry is measured, not estimated

Every number in `meridian.css` comes from the reference render, which is 611px
wide for an 8.5in page — one CSS pixel to one point, so a measurement in pixels
is a measurement in points:

| Element                  | Measured                                 |
| ------------------------ | ---------------------------------------- |
| Crown band               | 91pt tall, full bleed                    |
| Monogram rules           | 54pt each, 13pt clear of the monogram    |
| Name                     | cap height 14pt, centred, small capitals |
| Contact rule             | 22pt tall, `#a84026`, full bleed         |
| Hairline under the rule  | 0.75pt, full width                       |
| Page margin              | 36pt                                     |
| Main column              | 344pt                                    |
| Gutter → hairline → rail | 22pt / 0.75pt / 21pt                     |
| Sidebar                  | 153pt                                    |
| Divider dot              | 5pt, centred on the heading it marks     |
| Body                     | 9.5pt over a 12pt line                   |
| Section headings         | cap height 10pt, small capitals          |

Written as multipliers on `--m-scale`, like both templates before it, so the
size control preserves the relationships rather than breaking them.

## Risks / Trade-offs

- **The two-column ATS risk is real and is disclosed, not mitigated away.** See
  decision 1.
- **The per-flow paginator touches shared machinery.** Contained by the
  degenerate-map property in decision 2 and by keeping the existing pagination
  tests unchanged.
- **The dot beside each sidebar heading is decoration on a hairline.** Drawn
  with a pseudo-element on the heading, so it cannot exist without a heading to
  mark and cannot drift from it.

## Migration Plan

None. A new catalog entry and a new renderer; nothing stored changes shape, and
a resume already using another template is untouched.

## Open Questions

None.
