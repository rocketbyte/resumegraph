## 1. The catalog (`libs/core`)

- [x] 1.1 `libs/core` — an `executive` entry in `TEMPLATES` with its own description, page size and
      **its own** ATS guarantees. It does not claim a single column, because it is not one; it says
      the columns are visual and the extracted text stays linear.
- [x] 1.2 `libs/core` — tests: the two templates' guarantees differ, and Executive's makes no
      single-column claim.

## 2. The template (`apps/web`)

- [x] 2.1 `apps/web` — `templates/executive/ExecutiveDocument.tsx`: the reference's header band with
      a derived monogram, and every section it shows — summary, skills, experience, education,
      languages, personal information, locations, websites — each omitted rather than rendered empty.
- [x] 2.2 `apps/web` — the same domain paths Harvard uses, so an overlay written under one template
      applies unchanged under the other. Asserted by test.
- [x] 2.3 `apps/web` — `executive.css`: navy band, small-capital headings over hairline rules,
      two-column skills via CSS `columns` over ONE list, right-aligned italic dates, and
      `print-color-adjust: exact` so white-on-navy survives printing.
- [x] 2.4 `apps/web` — languages read from the skills group that names them; entry locations omitted.
      Both are domain gaps, recorded in `design.md` rather than papered over.

## 3. Per-page decoration (`apps/web`)

- [x] 3.1 `apps/web` — `PagedSheet` takes `sheetClassName`; the registry supplies it. The navy frame
      is drawn on every SHEET, because a border on the document would draw once around a continuous
      flow and align with no page.
- [x] 3.2 `apps/web` — sheets stay inert: no content, still `aria-hidden`, no effect on measurement.

## 4. Pagination correctness (`apps/web`)

- [x] 4.1 `apps/web` — the paginator **verifies and corrects**. Predicting how far a block moves was
      wrong twice over: a pushed block's margin collapses with its section's, and a multi-column
      block settles to a different height after layout. A heading ended up floating in the gap
      between two pages. The residual is now measured and corrected, bounded.
- [x] 4.2 `apps/web` — the offset stays a MARGIN, deliberately: it moves the block's box so the
      correction can observe whether it worked. Padding moves only the content inside the box, which
      made the correction loop run forever.

## 5. Stored (`apps/api`)

- [x] 5.1 `apps/api` — `seed-templates`: writes `templates/{id}` from the catalog, idempotently,
      leaving an operator's edits alone. A command, not a startup hook.
- [x] 5.2 `apps/api` — an nx target, so it is `pnpm nx run api:seed-templates`.

## 6. Tests

- [x] 6.1 `apps/web` — `executive.spec.tsx`: every section renders; an absent one is omitted; the
      monogram follows the name and is not editable; languages leave the skills columns; the skills
      list stays linear; no tables or images; the same domain paths as Harvard.
- [x] 6.2 `apps/web` — `template.spec.tsx`: an overlay applies in BOTH templates — the property #29
      designed for and could not demonstrate with only one template.

## 7. Close-out

- [x] 7.1 Repo — `nx sync:check`, `nx format:check`, `nx run-many -t lint typecheck test build`.
- [x] 7.2 `openspec` — `openspec validate executive-template --strict`.
- [x] 7.3 `openspec` — ROADMAP: insert at 32, renumber `resume-pdf-export` → 33 and
      `latex-render-service` → 34 in the same edit.
