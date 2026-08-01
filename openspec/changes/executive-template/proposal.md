# executive-template

## Why

The catalog holds one template. Every argument for the chooser built in #31 — a
grid, a selected state, an order, a badge — is currently an argument about a list
of one, and a candidate whose industry does not read a Harvard résumé has nowhere
to go.

It is also the first real test of the claim the architecture has been making
since #29: that a template is a **renderer over `ResumeObject`**, that switching
costs zero tokens, and that the presentation overlay is template-independent. A
second template either demonstrates that or exposes it.

## What Changes

- **A second template, `executive`**, built to the supplied reference: a navy
  header band carrying a monogram, the name in large caps, and the contact line;
  then white body sections with small-caps navy headings separated by hairline
  rules; a **two-column skills list**; experience entries with a
  `Title / Company` line and a right-aligned date range; and the reference's
  remaining sections — education, languages, personal information, locations, and
  websites/profiles.

- **It renders every section the reference shows, from data the domain already
  holds.** No section is invented and none is dropped:

  | Reference section              | Source                                                 |
  | ------------------------------ | ------------------------------------------------------ |
  | Header, monogram               | `name` (initials derived), `contact`, `links`          |
  | Professional summary           | `summary`                                              |
  | Technical skills               | `skills[].items`, flattened into two columns           |
  | Experience                     | `experience[]`                                         |
  | Education                      | `education[]`                                          |
  | Languages                      | the `skills` group whose category names languages      |
  | Personal information           | `headline`                                             |
  | Locations                      | `contact.location`                                     |
  | Websites, portfolios, profiles | `links[]`                                              |
  | Certifications                 | `certifications` (kept, though the reference has none) |

- **Sheets can carry template decoration.** The Executive page is framed in navy
  on every page, not just the first, so `PagedSheet` gains a class hook and the
  frame is drawn on each **sheet** — which are inert decoration behind the flow,
  so no content moves and nothing about pagination changes.

- **Its ATS guarantees are its own, and honest.** They do not claim "single
  column", because the skills list is two columns. They state what is true: the
  columns are CSS columns over one list, so the **text order a parser reads stays
  linear**, and the header's colour is forced to print rather than relying on the
  browser's background-graphics setting.

- **The template is stored.** It joins the catalog in `libs/core`, so
  `resolveTemplates` offers it immediately, and a `seed-templates` command writes
  the `templates/{id}` configuration documents #31 introduced, so an operator can
  order, feature or disable it without a deploy.

## Non-goals

- **No new domain fields.** Two things the reference shows have no home in
  `ResumeObject`: a **location per experience and education entry**, and
  **languages as a first-class list**. Adding either means changing the writer's
  structured-output schema, which is an LLM-contract change with prompt and cost
  consequences, owned by `domain-model` rather than by a template. Languages are
  therefore read from the `skills` group that names them; entry locations are
  omitted. Both are recorded in `design.md` as the deliberate gap they are.

- **No change to the date format.** Dates render as stored — `YYYY-MM` and
  `Present` — which is what the knowledge base requires and what Harvard shows.
  The reference's `01/2024 - Current` is a display convention this product does
  not use, and a per-template format would make the same résumé say two things.

- **No LLM call, no metering, no new endpoint.**

## Capabilities

### Modified Capabilities

- `template-rendering`: the catalog SHALL offer more than one template, each
  stating its own ATS guarantees, and a template MAY decorate the sheets its
  document is paginated onto.

## Impact

**Code**

- `libs/core/src/lib/template.ts` — an `executive` catalog entry with its own
  description, page size and ATS guarantees.
- `apps/web/src/features/template/templates/executive/` — `ExecutiveDocument.tsx`
  and `executive.css`; a registry entry; `PagedSheet` gains `sheetClassName`.
- `apps/api/src/dev/seed-templates.ts` — writes the `templates/{id}` documents,
  idempotently, as a command rather than a startup hook.

**Contracts and data**

- No schema, endpoint or stored-document shape changes. A presentation written
  against Harvard applies unchanged to Executive, because the overlay addresses
  `ResumeObject` paths rather than template structure — which is the property
  this change exists to prove.

**Cost**

- **Zero LLM spend change.** A template is a renderer; switching is a re-render.

**PII**

- None added. The template reads the résumé it is given and stores nothing.

**Risk**

- **White-on-navy disappears if backgrounds are not printed.** Forced with
  `print-color-adjust: exact`; stated in the template's ATS notes rather than
  left for a candidate to discover on paper.
- **Two columns are an ATS risk when they are real columns.** These are CSS
  columns over a single list, so the DOM and the extracted text stay linear; a
  test asserts the skills list is one list, not a grid of cells.
