# template-catalog-expansion

## Why

The catalog holds four templates. Candidates choosing a resume design expect a shelf, and the
thirteen designs in `tmp_templates/` are the ones this product has decided to offer: Ivy League,
Classic, Compact, Timeline, Modern, Stylish, Creative, Contemporary, Double Column, Double Column
with Logos, Elegant, Elegant with Logos and Polished. Every one of them is badged ATS.

## What Changes

- **Thirteen templates**, each built like the four that exist: a catalog entry with its own `ats`
  guarantees, a document and entry components over the shared kit, its own stylesheet, its own
  spec, and a chooser miniature.
- **Every template renders every section the resume can hold** — summary, skills, experience,
  education, certifications, links, languages — plus the candidate's **own sections**, which each
  template places in its own layout rather than appending to the end of a column that is not
  theirs.
- **What the resume cannot hold is not invented.** The references show portrait photos, company
  logos, a time-allocation donut and proficiency meters. Where a design has a portrait, the
  template draws an **initials avatar**; where it has company logos, an **initials chip**. The
  chart and the meters are omitted: no stored value backs them.
- **The landing gallery becomes a curated shop window.** It shows the templates it has panels for
  rather than one panel per catalog entry — a panel is hand-built markup against a gzipped budget,
  and seventeen of them would cost several times it to say what the chooser says better. A panel
  naming a template the app cannot open is still a build failure.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `template-rendering`: the catalog offers seventeen templates, each built from the shared kit and
  holding every section.
- `marketing-site`: the gallery shows a curated set rather than the whole catalog.

## Impact

- `libs/core`: thirteen `TEMPLATES` entries.
- `libs/resume-templates`: a directory per template, and whatever the kit gains as the second
  template needs it (an avatar, a sidebar, an entry head).
- `apps/web`: a miniature per template.
- `apps/marketing`: the gallery renders its own set; no new panels.
- No data, API or PII change. **Zero LLM spend** — switching template stays a data operation.

## Order

One template at a time, each finished — renderer, miniature, spec, and a real PDF render checked
against its reference — before the next is started.
