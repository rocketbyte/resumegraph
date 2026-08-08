# cobalt-template

## Why

Three templates exist. Two are one column, and the third — Meridian (#45) — is
two, but it is a **dark** page: a full-bleed charcoal crown band over a
terracotta contact rule, and its whole visual argument is the band. A candidate
who wants a side-by-side résumé that is nevertheless **ink on white paper** has
no option, and neither does a candidate who prints on a machine, or through a
browser, that will not paint background colours: Executive and Meridian both
disclose that they force their bands to print, which is a promise about a
browser setting rather than about paper.

This change adds the fourth template, built to a supplied two-page reference. It
is worth building for three reasons that are not "a fourth arrangement":

- **It is the first template that makes no printed mark that is not ink.** No
  band, no fill, no reversed type. Every mark is a glyph, a border, or a stroked
  outline, so it prints completely with background graphics turned off. That is
  a guarantee no template in the catalog can currently make, and it is
  checkable in the stylesheet rather than by eye.
- **It is the first template whose rail is on the left, and whose rail carries
  résumé substance** — the professional summary, the technical skills, **and the
  education**. Meridian's sidebar held keywords and links; nothing was lost if a
  parser read only the main column. Here a parser that skipped the narrow column
  would miss the candidate's degrees. That forces the reading-order requirement
  #45 wrote to say something stronger and simpler than it currently does.
- **It is the first consumer of #45's paginator generalisation rather than its
  author.** `data-flow` and `data-split` were introduced by Meridian and proven
  by Meridian. If they are the right shape, a second two-column template needs
  no new paginator vocabulary at all. This change is that test, and it declares
  up front that it adds none.

## What Changes

- **A fourth template, `cobalt`**, built to the supplied reference: a hexagonal
  **crest** in cobalt outline carrying the candidate's initials, set beside the
  name over two lines in the template's display serif, with the contact details
  stacked and right-aligned against the opposite margin; a **hairline closing
  the header** across the full text width; then a body of **two columns with no
  divider between them** — a narrow left rail and a wide right column — where
  **every section heading is set in the accent and underlined by a hairline
  spanning its own column**.

- **The columns are written in the order they are read.** Meridian's requirement
  says the _main_ column is written first, which was true of Meridian because
  Meridian's main column is also its left one. Cobalt's rail is on the left, so
  the two readings come apart, and the requirement is rewritten to the property
  that actually matters: a structural two-column template writes its columns in
  the order the page shows them, so that document order, extracted text, the
  printed text layer, and the order the keyboard moves through the fields are
  all one order. Meridian satisfies the rewritten rule unchanged and needs no
  code change. Cobalt's extraction reads: summary, skills, education,
  experience, languages, personal information, locations, links.

- **The palette is one accent, one ink, and one rule colour** — sampled from the
  reference, not eyeballed: `#1f58bc` for the crest, the name and every section
  heading; `#252525` for every word of the body, including the bullet markers;
  `#e9e9e9` for the header hairline and every heading underline. Two of the
  three are dark enough to survive a greyscale print, and the third is a rule
  that carries no information.

- **It renders every section the reference shows, from data the domain already
  holds.** No section is invented and none is dropped:

  | Reference section              | Column | Source                                                 |
  | ------------------------------ | ------ | ------------------------------------------------------ |
  | Crest, initials                | —      | `name` (initials derived)                              |
  | Name                           | —      | `name`                                                 |
  | Contact block                  | —      | `contact.email`, `contact.phone`, `contact.location`   |
  | Professional Summary           | rail   | `summary`                                              |
  | Technical Skills               | rail   | the `skills` groups that do not name languages         |
  | Education                      | rail   | `education[]`                                          |
  | Certifications                 | rail   | `certifications` (kept, though the reference has none) |
  | Experience                     | main   | `experience[]`                                         |
  | Languages                      | main   | the `skills` group whose category names languages      |
  | Personal Information           | main   | `headline`                                             |
  | Locations                      | main   | `contact.location`                                     |
  | Websites, Portfolios, Profiles | main   | `links[]`                                              |

- **The geometry is measured off the reference, not estimated.** Both supplied
  pages render an 8.5in page 611px wide — one CSS pixel to one point — so every
  number in `design.md` decision 7 is a measurement taken from the image, and
  close-out verifies the built document against those same numbers rather than
  against an impression.

## Non-goals

- **No new domain fields.** The reference prints a location on every experience
  and education entry — `Senior Software Engineer | New York, USA` under a role,
  `Madrid , Spain` under a school. `ExperienceSchema` and `EducationSchema` have
  neither field. This was settled by Executive (#32) and re-settled by
  Meridian (#45): adding one changes the
  writer's structured-output contract, which is a prompt change, a cost change
  and a new fabrication surface, and it belongs to `domain-model`. Entry
  locations are omitted.

- **No change to the date format.** The reference writes `01/2024 to Current`
  and `06/2017`. The product writes `2024-01 - Present`, because that is what
  the knowledge base requires and what the other three templates show. A
  per-template date format would make one résumé say two things.

- **No new paginator vocabulary.** Cobalt uses `data-flow`, `data-split` and
  `data-keep-with-next` exactly as #45 defined them. If this template needed a
  fourth attribute, that would be evidence #45 generalised in the wrong
  direction — so needing none is a result, and the change states it as one.

- **No divider between the columns.** The reference draws none, and adding one
  "for balance" would be inventing a mark the reference does not make.

- **No LLM call, no metering, no new endpoint, no schema change, no migration.**

## Capabilities

### Modified Capabilities

- `template-rendering`: a structural two-column template SHALL write its columns
  in the order they are read on the page — replacing the narrower rule that the
  main column is written first, which cannot be stated of a template whose rail
  is on the left. The catalog SHALL offer a template that makes no printed mark
  requiring a background colour.

## Impact

**Code**

- `libs/core/src/lib/template.ts` — a `cobalt` catalog entry with its own
  description, page size and ATS guarantees.
- `apps/web/src/features/template/templates/cobalt/` — `CobaltDocument.tsx`,
  `cobalt.css`, `CobaltThumb.tsx`; entries in `registry.ts` and `thumbnails.ts`;
  the miniature's boxes in `thumbnails.css`.
- `apps/web/src/features/template/templates/skills.ts` — **new, shared**: the
  one definition of which skills group names the candidate's languages. It is
  currently a private helper inside `MeridianDocument.tsx`, and a second copy
  would be a second answer to a question the specs state once. Meridian is
  switched to the shared helper in the same pass; its behaviour is unchanged and
  its tests hold it there.
- **No change to** `pagination.ts` or `PagedSheet.tsx`. Asserted, not assumed:
  see tasks 5.3.

**Contracts and data**

- No schema, endpoint or stored-document shape changes. `TemplateIdSchema` gains
  a member because it is derived from the catalog keys, which is additive — a
  stored `template_id` of `harvard`, `executive` or `meridian` still parses.
- A presentation written under any other template applies unchanged under
  Cobalt, because the overlay addresses `ResumeObject` paths rather than
  template structure. Asserted by test.

**Cost**

- **Zero LLM spend change.** A template is a renderer; switching is a re-render.

**PII**

- None added. The template renders the résumé it is given and stores nothing.
  The miniature in the chooser draws boxes, never résumé text.

**Ordering**

- `document-styling` (#36) is ordered before this change and owns wiring the
  document's **accent** and **density** into each template's stylesheet; its
  web-side tasks (2.1–2.4) are still open and name the templates that existed
  when it was written. Because #36 comes first, it cannot wire a template that
  does not yet exist, so **Cobalt ships accent- and density-aware itself**,
  following the `--x-accent` / `--x-density` pattern #36 establishes. If #36's
  web tasks are still open when this is built, Cobalt defines the same
  properties with its own defaults and behaves identically — the pattern costs
  nothing to adopt early and a retrofit later.
- `resume-pdf-export` (#38) moves every template into `libs/resume-templates`.
  Cobalt is written to the same shape as the other three, so it moves with them
  rather than becoming an exception to that migration.

**Risk**

- **Two structural columns are a real ATS risk, and here the rail carries
  degrees.** Mitigated as far as markup can mitigate it — no table, no
  positioned overlay, and document order identical to visual order — and
  **disclosed** in the template's own guarantees, which state the extraction
  order explicitly rather than reassuring in the abstract. A candidate choosing
  this template is told what it is.
- **The heading rules are `#e9e9e9`, which is a faint mark on paper.** Accepted:
  it is the reference's own value, the rules separate sections that are already
  separated by an accent-coloured heading, and nothing is lost if a printer
  drops them. Recorded so that a future report of "the lines don't print" is
  answered by a decision rather than re-litigated.
- **The crest is a drawn shape in a catalog whose guarantees say "no images
  carrying meaning".** It carries none — the initials over it are real text and
  the outline is decoration — and it is drawn as a stroked outline rather than a
  filled shape precisely so that it prints as foreground ink. Held by test:
  the crest has no accessible name and the document's extracted text is
  unchanged by its presence.
