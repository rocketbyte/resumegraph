# resume-editor-surface

## Why

The designer works and does not look like it. Opened on a laptop, the first
**370 pixels** are a page title and a link — "Design", "Back to the resume" —
above a rail, a save bar, a toolbar, and a hint line, and only then the document
the screen exists to show. Four horizontal bands of chrome before any content.

Three specific things are wrong with it.

**It is not called what it is.** "Design" suggests choosing a look. The screen is
where a candidate edits their résumé — the text, the formatting, the template —
and the URL says `/design` too. Nobody looking for "the editor" would guess it.

**The actions are scattered and incomplete.** Save sits in its own bar above the
formatting toolbar, in the middle of the screen, next to a sentence about
Starter plans. There is no download at all: the only way out is the browser's
own print dialog, reached from a button labelled "Print / Save as PDF" that a
candidate has to know means "export".

**The template rail is a list of one with no shape.** The chosen template's
description and its ATS guarantees are stacked in the same visual weight as the
selector itself, so the thing you pick and the thing you read about it are
indistinguishable — and there is no room for a second template to arrive.

There is also a fourth thing, invisible on the screen: **which templates exist,
and in what order, is compiled in.** Turning one off, promoting one, or badging
one as new needs a deploy.

## What Changes

- **"Design" becomes "Editor"**, in the heading, the entry points, and the
  address: `/resumes/:id/editor`. The old `/design` URL **redirects**, so a link
  somebody already has keeps working.

- **The header collapses.** The oversized title block and the duplicate "back"
  link go; the shell's own "Back to documents" bar already carries the way out.
  The document starts near the top of the screen instead of below four bands.

- **One action bar.** The separate save bar is folded into the formatting
  toolbar, with **Save** and **Download** at its end where a document editor puts
  them. The save state is a quiet indicator beside them rather than a sentence
  occupying its own row.

- **Download offers real formats.** A menu with **PDF** (the browser's print
  path — real text layer, exact Letter geometry) and **plain text** (the
  ATS-paste-safe serialization that already exists). Word is listed and
  explicitly marked unavailable rather than omitted, because a candidate who
  needs `.docx` should learn that here and not after hunting for it. The menu is
  built so #32's server-rendered PDF and #33's LaTeX arrive as entries.

- **The rail is rebuilt as a template chooser**: a modern card per template
  showing its name, page size and a preview of its shape, with the selected one
  unmistakable. **Harvard is present and selected by default**, which is what a
  freshly tailored resume already gets. The chosen template's description sits
  under the chooser, and **ATS-safe by construction moves to the bottom** — it is
  reassurance, not a control.

- **Template availability becomes operator-configurable data.** A Firestore
  `templates/{id}` document carries `enabled`, `order`, `featured` and an
  optional `badge`, layered over the code catalog and served by a new
  `GET /templates`. The renderer-bound facts — id, page size, ATS guarantees —
  **stay in `libs/core`**, because a database row cannot change how a renderer
  draws, and an ATS guarantee that is not verifiable in code is not a guarantee.
  Config that is missing or unreachable falls back to the catalog, so the editor
  works with an empty collection and with Firestore down.

## Non-goals

- **No new export renderer.** PDF is still the browser's print path and plain
  text is still `resumeToText`. `.docx` is not built — it would mean authoring
  every template a third time, in OOXML, and keeping three renderings identical.
  The server-rendered PDF is #32 and LaTeX is #33.

- **No second template.** The chooser is rebuilt to hold several and ships with
  the one that exists. Inventing a template to fill the rail would be inventing
  ATS guarantees to go with it.

- **No admin UI.** The `templates` documents are operator-edited (console, or a
  seeding script). A screen for editing them is not this change.

- **No change to what formatting can do**, to the overlay, to pagination, or to
  the metering and entitlement rules. `template_export` still gates export only.

- **No new LLM call.** Unchanged, and for the same reason as #29 and #30.

## Capabilities

### Modified Capabilities

- `template-rendering`: the catalog SHALL be layerable with operator
  configuration that decides which templates are offered and in what order,
  without moving the renderer-bound facts out of code.
- `template-editing`: the editing surface SHALL be named the Editor, addressed
  as such, and SHALL present its actions — save and export — as one bar.
- `resume-library`: the entry point into the editor SHALL be named and addressed
  consistently with it.

## Impact

**Code**

- `libs/core` — `TemplateConfigSchema` (`enabled`, `order`, `featured`, `badge`)
  and `resolveTemplates(catalog, config)`, a pure layering function; a new
  `TemplateConfigStore` port in `domain-ports`.
- `apps/api` — a Firestore `TemplateConfigStore` adapter, and `GET /templates`
  returning the resolved list. Unauthenticated-safe: it discloses no user data.
- `apps/web` — `routes/EditResume.tsx` (renamed from `DesignResume`), a rebuilt
  `TemplateRail`, `DownloadMenu`, the merged action bar, and the route rename
  plus a redirect from `/design`.

**Contracts and data**

- A **new Firestore collection**, `templates/{id}`. It holds **no personal
  data** — it is product configuration — and needs **no security rule**: the
  default deny is correct, because the browser reads it through `GET /templates`
  and the Admin SDK bypasses rules. This is the same reasoning already recorded
  for the payment collections.
- `GET /templates` is new and additive. No existing endpoint, schema or stored
  document changes; presentations written by #29/#30 are untouched.

**Cost**

- **Zero LLM spend change.** No prompt, node, model call or model-output field.

**PII**

- None added. The new collection is configuration; the new endpoint returns the
  same catalog for every caller and reads nothing owner-scoped.

**Risk**

- **Config could hide every template.** `resolveTemplates` guarantees a
  non-empty result: if configuration would leave nothing enabled, the catalog
  default is offered anyway, because an editor with no template is a broken
  screen and a misconfiguration should not produce one.
- **A stored presentation may name a template configuration has disabled.** It
  still renders — disabling removes a template from the _chooser_, never from a
  resume already using it, which would silently restyle somebody's document.
