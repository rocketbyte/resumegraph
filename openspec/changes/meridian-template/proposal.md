# meridian-template

## Why

The catalog holds two templates and both are **one column**. Harvard sets its
skills inline; Executive reflows one list into two visual tracks. Neither puts
anything beside the main flow, so a candidate who wants the shape most senior
CVs are read in — a running narrative with a keyword rail alongside it — has
nowhere to go, and the chooser built in #31 is still choosing between two
arrangements of the same column.

It is also the first template that the **paginator cannot render**. Everything
since #30 has paginated by pushing `[data-block]` elements down a single
continuous flow, accumulating one running offset. That model is not a
simplification of a two-column page — it is wrong for one: a push applied in the
left column would shift every measured position in the right, and the sidebar
would walk off the sheet. `template-rendering` already requires that content
crossing a page boundary is moved whole rather than split across the gap, so a
side-by-side template is either paginated properly or it violates a requirement
that is already in force.

## What Changes

- **A third template, `meridian`**, built to the supplied reference: a
  full-bleed **charcoal crown band** carrying a rule-flanked monogram over the
  name in serif small capitals; a **terracotta contact rule** beneath it holding
  location, phone and email separated by bullets; then a body split by a
  **full-height hairline** into a main column and a sidebar, with a small filled
  **dot on the hairline beside every sidebar heading**.

- **The page is two columns, and the catalog says so.** Executive's guarantees
  could truthfully say its columns were visual, because they are `columns` over
  one list. Meridian's are structural, so its guarantees say the honest thing
  instead: the main column is written **first** in the document, so extracted
  text reads the resume through and then the rail. This template does not claim
  what the other two claim, and the chooser shows the difference.

- **`PagedSheet` learns about independent flows.** A `[data-flow]` ancestor
  groups the blocks that share one column; a flow accumulates its own offset and
  its own sheet counter, and the page count is the deepest sheet any flow
  reaches. A document with no `[data-flow]` element is one flow — which is every
  existing template, measured by exactly the code path they are measured by
  today.

- **It renders every section the reference shows, from data the domain already
  holds.** No section is invented and none is dropped:

  | Reference section              | Column  | Source                                                 |
  | ------------------------------ | ------- | ------------------------------------------------------ |
  | Crown band, monogram           | —       | `name` (initials derived)                              |
  | Contact rule                   | —       | `contact.location`, `contact.phone`, `contact.email`   |
  | Professional summary           | main    | `summary`                                              |
  | Experience                     | main    | `experience[]`                                         |
  | Education                      | main    | `education[]`                                          |
  | Certifications                 | main    | `certifications` (kept, though the reference has none) |
  | Languages                      | main    | the `skills` group whose category names languages      |
  | Personal information           | main    | `headline`                                             |
  | Locations                      | main    | `contact.location`                                     |
  | Technical skills               | sidebar | the remaining `skills` groups                          |
  | Websites, portfolios, profiles | sidebar | `links[]`                                              |

- **The palette is two inks and paper.** Sampled from the reference rather than
  eyeballed: `#383838` for the band, every rule, every heading and every word,
  and `#a84026` for the contact rule alone. Both survive a greyscale print,
  which is the property the ink palette in `libs/core` exists to protect.

## Non-goals

- **No new domain fields.** The reference prints a location per experience and
  education entry (`Doral Health & Wellness - New York, USA`) and treats
  languages as a first-class list. `ResumeObject` has neither. Adding them is a
  change to the writer's structured-output contract — a prompt change, a cost
  change, and a fabrication surface — owned by `domain-model`, not by a
  template. Executive settled this in #32 and this change does not reopen it:
  entry locations are omitted, languages are read from the skills group that
  names them.

- **No change to the date format.** The reference writes `01/2024 - Current`.
  The product writes `2024-01 - Present`, because that is what the knowledge
  base requires and what the other two templates show. A per-template date
  format would make one resume say two things.

- **No second paginator.** The two-column case is handled by generalising the
  one that exists, not by giving this template a renderer of its own.

- **No LLM call, no metering, no new endpoint, no migration.**

## Capabilities

### Modified Capabilities

- `template-rendering`: the catalog SHALL offer a template whose body is two
  structural columns; a template SHALL be able to declare independent flows, and
  pagination SHALL be measured per flow so a column is broken by its own content
  rather than by another column's.

## Impact

**Code**

- `libs/core/src/lib/template.ts` — a `meridian` catalog entry with its own
  description, page size and ATS guarantees.
- `apps/web/src/features/template/templates/meridian/` — `MeridianDocument.tsx`,
  `meridian.css`, `MeridianThumb.tsx`; entries in `registry.ts` and
  `thumbnails.ts`; the miniature's boxes in `thumbnails.css`.
- `apps/web/src/features/template/pagination.ts` — `planPagination`, the break
  model lifted out of `PagedSheet` so it can be handed measurements and held to
  its answer; per-flow offsets and sheet counters, keyed by a block's nearest
  `[data-flow]` ancestor.
- `apps/web/src/features/template/PagedSheet.tsx` — now reads the layout, calls
  the model, and writes the margins it returns.

**Contracts and data**

- No schema, endpoint or stored-document shape changes. A presentation written
  under Harvard or Executive applies unchanged under Meridian, because the
  overlay addresses `ResumeObject` paths rather than template structure.

**Cost**

- **Zero LLM spend change.** A template is a renderer; switching is a re-render.

**PII**

- None added. The template renders the resume it is given and stores nothing.

**Risk**

- **Two structural columns are a real ATS risk, unlike Executive's visual
  ones.** Mitigated as far as markup can mitigate it — the main column is first
  in the DOM, there is no table and no positioned overlay, so a parser reading in
  document order gets the whole resume and then the rail — and **disclosed** in
  the template's guarantees rather than hidden behind the phrasing the
  single-column templates use. A candidate choosing this template is told what
  it is.
- **A per-flow paginator could change how existing templates break.** It does
  not: with no `[data-flow]` element every block resolves to the same flow, which
  is arithmetically the single running offset the code already kept. Asserted by
  keeping the existing pagination tests green and by a test that a
  single-flow document paginates identically.
- **Two paginator defects were found only by opening the real editor**, after a
  static render had been checked and passed. Both came from assuming a
  `[data-block]` is always placeable: a heading was held against the rail's
  56-item list — one block, taller than the paper — so it was pushed to a fresh
  sheet every time and left the sheet it came from blank; and the list then ran
  across the boundary because a block moves whole or not at all. Fixed by not
  holding a heading against a block that fits nowhere, and by letting a container
  mark itself `data-split` so its list items become the blocks. See `design.md`,
  decision 2b.
- **The hairline ran through the gap between two sheets.** First recorded as an
  accepted artifact; that judgement was wrong once seen in the editor. Fixed at
  the canvas rather than in the template — nothing is drawn in the gutter,
  because the gutter is not part of any page — with a mask carried only by a
  document that actually has a boundary. See `design.md`, decision 3.
