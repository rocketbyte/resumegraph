## 1. Template configuration (`libs/core`)

- [x] 1.1 `libs/core` — `template.ts`: `TemplateConfigSchema` (`template_id`, `enabled`, `order`,
      `featured`, `badge`), all optional except the id, so a partial document is valid config.
- [x] 1.2 `libs/core` — `resolveTemplates(configs?)`: pure layering over `TEMPLATES`. Unknown ids
      ignored; disabled removed; sorted by `order` then catalog order; **never empty** (falls back
      to the default), which is design decision 2.
- [x] 1.3 `libs/core` — `OfferedTemplateSchema` (catalog facts + `featured`/`badge`) as the wire
      shape for `GET /templates`, and the `TemplateConfigStore` port in `ports/`.
- [x] 1.4 `libs/core` — tests: no config = catalog; disable/order applied; unknown id ignored;
      all-disabled still yields the default; ATS guarantees and page size come from the catalog and
      are not overridable.

## 2. The API (`apps/api`)

- [x] 2.1 `apps/api` — `adapters/firestore-template-config-store.ts`: reads `templates/{id}`.
      Returns `[]` rather than throwing when the collection is absent or unreachable — no config is
      the same as no overrides.
- [x] 2.2 `apps/api` — `GET /templates` returning the resolved list. Reads nothing owner-scoped and
      returns the same body for every caller.
- [x] 2.3 `apps/api` — wire the store into `composition.ts` (and the in-memory dev/test stack), and
      through `traceStore` like every other port.
- [x] 2.4 `apps/api` — tests: served list matches resolution; a store that throws still serves the
      catalog; the response carries no owner data; `firestore.rules` needs no change and a comment
      records why (design decision 6).

## 3. The editor surface (`apps/web`)

- [x] 3.1 `apps/web` — rename `DesignResume` → `EditResume`, route `/resumes/:id/editor`, and a
      redirect from `/resumes/:id/design`. Update the entry points in `SavedResume` and the review
      step, and their labels.
- [x] 3.2 `apps/web` — collapse the header: drop the oversized title block and the duplicate back
      link; the shell's bar already carries the way out. Guidance becomes subordinate text.
- [x] 3.3 `apps/web` — fold the save bar into `FormatToolbar`: save state indicator, **Save** and
      **Download** at the end of the bar.
- [x] 3.4 `apps/web` — `DownloadMenu`: PDF (print path) and plain text; Word listed and disabled.
      Entitlement gates the menu, not the chooser or editing. The text itself is built by a pure
      `presentedResumeText` in `resumeText.ts` — the download plumbing (Blob, anchor) is browser
      glue, and the behaviour worth guarding is that the file says what the document says.
- [x] 3.5 `apps/web` — rebuild `TemplateRail` as a chooser: card per offered template (name, page
      size, selected mark, featured/badge), then the selected template's description, then the ATS
      guarantees **last**.
- [x] 3.6 `apps/web` — read `GET /templates` through the client, falling back to the core catalog
      when the request fails, so the editor opens either way.
- [x] 3.7 `apps/web` — `editor.css` / `toolbar.css`: the compact header, the single action bar, the
      chooser cards, the download menu.

## 4. Tests (`apps/web`)

- [x] 4.1 `apps/web` — the route: `/editor` renders, `/design` redirects to it, the heading and the
      entry-point labels name the editor.
- [x] 4.2 `apps/web` — the action bar: formatting, save and download share one bar; save state
      distinguishes dirty/saving/saved/error.
- [x] 4.3 `apps/web` — download: PDF invokes the print path; plain text downloads the presented
      resume's text; Word is present and disabled; the menu is entitlement-gated while editing is
      not.
- [x] 4.4 `apps/web` — the rail: order follows the served list; selected card marked; description is
      the selected template's; ATS guarantees render last; a failed fetch still renders the catalog.

## 5. Close-out

- [x] 5.1 Repo — `nx sync:check`, `nx format:check`, `nx run-many -t lint typecheck test build`.
- [x] 5.2 `openspec` — `openspec validate resume-editor-surface --strict`.
- [x] 5.3 `openspec` — ROADMAP: insert at 31, renumber `resume-pdf-export` → 32 and
      `latex-render-service` → 33 in the same edit.
