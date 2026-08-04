## 1. The catalog (`libs/core`)

- [x] 1.1 `libs/core` — a `meridian` entry in `TEMPLATES` with its own description, page size and
      **its own** ATS guarantees. It states that the layout is two columns and which column is read
      first, and it does not reuse Executive's "extracted text stays linear" claim, because that
      property does not hold for structural columns.
- [x] 1.2 `libs/core` — tests: all three templates' guarantees differ; Meridian's names two columns
      and a reading order; Meridian's does not claim linearity and Executive's does.

## 2. Pagination across independent flows (`apps/web`)

- [x] 2.0 `apps/web` — the model moved OUT of `PagedSheet` into `pagination.ts`, which the plan did
      not call for. The reason arrived with 2.4: jsdom has no layout engine, so every measurement
      taken through the DOM is zero and a test that goes that way can only assert that pagination
      does no harm. Reading the layout and deciding where the sheets end fail for different reasons;
      split, the second half can be handed measurements and held to its answer.
- [x] 2.1 `apps/web` — `planPagination`: a block's **flow** is its nearest `[data-flow]` ancestor, or
      the document root. Each flow carries its own running offset and its own sheet counter; the
      page count is the deepest sheet any flow reaches.
- [x] 2.2 `apps/web` — `data-keep-with-next` measures the next block **in the same flow**, so a
      heading at the foot of one column is not held against a block in the other.
- [x] 2.3 `apps/web` — a document with no `[data-flow]` element resolves every block to one flow, so
      the arithmetic is the single running offset the code already kept. The correction loop is
      untouched: it is per-block and already flow-agnostic.
- [x] 2.4 `apps/web` — `pagination.spec.ts`: a single-flow document carries one running offset the
      whole way down; two flows do not displace each other; each column breaks by its own height;
      the page count follows the DEEPEST column, not the last one written; a sidebar heading is kept
      with the sidebar block after it, and a main-column heading is not moved for a sidebar block's
      height.

## 3. The template (`apps/web`)

- [x] 3.1 `apps/web` — `templates/meridian/MeridianDocument.tsx`: the crown band with its
      rule-flanked derived monogram and the name in small capitals; the contact rule; the
      two-column body with the main column written **first**; every section omitted rather than
      rendered empty.
- [x] 3.2 `apps/web` — the same domain paths Harvard and Executive use, so an overlay written under
      any of the three applies unchanged under the others. Asserted by test.
- [x] 3.3 `apps/web` — `meridian.css`: the measured geometry from `design.md` decision 6, every
      size a multiplier on `--m-scale`; the divider as a `border-left` on the stretched sidebar; the
      dot as a pseudo-element on each sidebar heading; `print-color-adjust: exact` on both bands.
- [x] 3.4 `apps/web` — the display face is the template's serif stack and the body face is the
      candidate's chosen `DOCUMENT_FONTS` entry (`design.md` decision 4).
- [x] 3.5 `apps/web` — languages read from the skills group that names them and kept out of the
      sidebar's technical rail; entry locations omitted. Both are the domain gaps #32 recorded.

## 4. The chooser (`apps/web`)

- [x] 4.1 `apps/web` — `MeridianThumb`: the crown band, the accent rule under it, and the divided
      body — the three things that distinguish it at 5rem, and nothing else.
- [x] 4.2 `apps/web` — registry and thumbnail entries, so the totality tests over `TemplateId`
      stay satisfied.

## 5. Tests

- [x] 5.1 `apps/web` — `meridian.spec.tsx`: every section renders; an absent one is omitted; the
      monogram follows the name and is not editable; languages leave the sidebar; the main column
      precedes the sidebar in document order; a marker is drawn beside each sidebar heading; no
      tables or images; the same domain paths as Harvard.
- [x] 5.2 `apps/web` — the catalog entry's guarantees are asserted against what the renderer does,
      not merely against each other.

## 6. Close-out

- [x] 6.1 Repo — `nx format:check`, `nx run-many -t lint typecheck test build`.
- [x] 6.2 `openspec` — `openspec validate meridian-template --strict`.
- [x] 6.3 `openspec` — ROADMAP: a Phase 6.5 row at 45, with the note on why it is appended rather
      than inserted beside the other template changes; `latex-render-service` renumbered 45 → 46 in
      the same edit.
- [x] 6.4 Verified against the reference render, not by eye: the document was rendered in Chrome and
      measured. Crown 0–91.4, contact rule 91.4–113.9, first heading at 144.9, main column 35.9–379.4,
      divider at 401.3, rail to 575.1 — every one within about a point of the reference's own
      numbers. The first pass had the crown band 7pt too tall; the padding and the name's leading
      were corrected against the measurement rather than adjusted until it looked right.
