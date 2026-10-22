# resume-document-formatting

## Why

`resume-template-editor` (#29) shipped a designer whose text is editable and whose design is
**unaddressable** — no node accepts a style, colour, size or alignment prop. That was the right
call for one template and one release: it made "you cannot produce an ATS-hostile document with
this editor" a structural guarantee rather than a promise.

It is now too strict in two specific ways, and a candidate meets both within a minute of opening
the screen.

**They cannot make the document theirs.** A resume is a personal document. The one everybody
actually wants to change — the typeface, whether it runs a little tighter to fit on one page, a
heading that reads better bold or centred — is exactly what the editor refuses. Every competing
tool offers this; a candidate who needs Garamond because that is what their industry reads has no
recourse but to leave.

**They cannot see the pages.** The designer renders one continuous 8.5in-wide sheet that simply
grows. A resume is judged on being one page, or on where the second page begins — and the editor
that produces it will not say. The candidate finds out at the print dialog, which is the worst
possible moment and the one place the product has no ability to help.

## What Changes

- **A formatting toolbar** above the document: document-wide typeface, size scale and ink; and,
  for whichever line is selected, bold / colour / alignment. Professional and legible, grouped
  the way a document editor groups these, with the selected field's state reflected live.

- **Formatting is constrained, not arbitrary.** The catalog gains three curated sets in
  `libs/core`, as data: **six ATS-vetted typefaces** (Helvetica, Arial, Georgia, Garamond,
  Calibri, Times), a **palette of professional ink tones**, and a **document scale bounded to
  85–120%**. Every reachable combination still satisfies the template's stated ATS guarantees, so
  the rail's "ATS-safe by construction" claim stays true. There is no colour picker, no font
  upload, no free numeric size — a candidate cannot produce a pink 40pt resume, because that is
  not a thing this editor can express.

- **Formatting applies per field, never per word.** Selecting a bullet and pressing Bold bolds
  that bullet. There is no inline mark model, no ranges, no `contenteditable` rich text — so the
  stored resume remains exactly the strings the writer produced, and plain-text copy-out, future
  PDF export and ATS extraction all keep reading the same text they read today.

- **The document paginates into real sheets.** The canvas shows discrete US-Letter pages with a
  gap and a page number between them, and content that would straddle a boundary is pushed whole
  onto the next sheet — the same rule the print stylesheet already applies. What the candidate
  sees on screen is what comes out of the printer.

- **All of it rides in the presentation overlay**, so it is stored, owner-scoped, and deleted with
  the run exactly as the text edits already are. **No API change**: `PUT /runs/:id/presentation`
  and `GET /runs/:id` carry the larger object with no new route, no new collection, no migration.

- **The lock is redefined, not deleted.** Nodes still accept no `style` and no `className`, are
  still not canvases, and still have no drag handle. What they now accept is a **bounded set of
  named formatting values** drawn from the catalog. The test that enforced "no presentational
  prop" becomes a test that enforces "no _arbitrary_ presentational prop", which is the property
  that was actually load-bearing.

## Non-goals

- **No inline rich text.** No bolding a word inside a bullet, no mixed formatting within a line.
  It would require a mark model in the stored overlay and every downstream consumer — copy-out,
  #31's PDF renderer, ATS text extraction — would have to learn it. Per-field formatting buys most
  of the value for a fraction of the risk to text fidelity.

- **No free-form colour or font input.** No hex field, no font upload, no arbitrary point size.
  See the ATS guarantee above; this is the constraint that lets the product keep its claim.

- **No layout editing.** Sections still cannot be reordered, added, removed, resized or moved, and
  margins and column structure remain the template's. Alignment of a line is not layout.

- **No manual page breaks.** Pagination is derived from content; the candidate cannot insert or
  drag a break. Where a break falls is a consequence of what they wrote and how they sized it.

- **No LLM assistance.** Unchanged from #29 and for the same reasons.

## Capabilities

### Modified Capabilities

- `template-editing`: the editor SHALL offer bounded document-wide and per-field formatting, and
  the immutability rule SHALL forbid arbitrary presentational props rather than all of them.
- `template-rendering`: a template SHALL render under a document style drawn from curated sets,
  and SHALL present the document as discrete pages at its stated page size.
- `billing-plans`: unchanged entitlements; the inclusion copy SHALL stay honest about what the
  designer now does.

## Impact

**Code**

- `libs/core/src/lib/template.ts` — `DOCUMENT_FONTS`, `INK_COLORS`, `SCALE_BOUNDS` as catalog
  data; `DocumentStyleSchema`, `FieldFormatSchema`; `ResumePresentationSchema` gains optional
  `style` and `formats`. Still zod-only.
- `apps/web/src/features/template/` — `FormatToolbar`, `PagedSheet` (pagination), formatting
  props threaded through the three editable nodes, `harvard.css` driven by CSS custom properties
  the style object sets.
- `apps/api` — **no change**. The presentation route validates whatever the schema accepts.

**Contracts and data**

- `ResumePresentationSchema` gains two **optional** fields. Every stored presentation written by
  #29 parses unchanged and renders identically, because absent style means template defaults.
- `formats` is a **list**, not a keyed map, for the reason `edits` is: `RunStore.update` writes
  through Firestore's `set(…, { merge: true })`, which deep-merges maps, so a cleared format would
  survive its own clearing.

**Cost**

- **Zero LLM spend change.** No prompt, node, model call or model-output field. Formatting and
  pagination are pure presentation over a resume the run already paid for.

**PII**

- Nothing added. Formatting values are enum members, numbers and field paths — no resume text
  beyond what the overlay already holds, on the same document, under the same retention.

**Risk**

- **Pagination is measured in the browser**, so a font that loads late could shift a break. Broken
  by measuring after fonts settle and re-measuring on resize; the print stylesheet remains the
  authority, and #31's server renderer is what removes the dependency entirely.
- **A candidate can still make a document worse** — a 120% scale that spills onto a third page is
  reachable. Scale bounds keep it recoverable, and the page view makes the consequence visible at
  the moment it happens rather than at the print dialog.
