## 1. The domain (`libs/core`)

- [x] 1.1 `libs/core` — `template.ts`: `DOCUMENT_FONTS` (six ATS-vetted entries, each `{ name,
stack }`), `INK_COLORS` (named palette, each `{ name, hex }`), `SCALE_MIN`/`SCALE_MAX`/
      `SCALE_STEP`. Catalog data beside `TEMPLATES`, zod-only.
- [x] 1.2 `libs/core` — `DocumentStyleSchema` = `{ font, ink, scale }`, each constrained to the
      catalog (`z.enum` from keys, scale bounded + multiple-of-step). Defaults documented as
      "absent means the template's own".
- [x] 1.3 `libs/core` — `FieldFormatSchema` = `{ path, bold?, align?, ink? }` and
      `ResumeFormatsSchema` as a **list** with unique paths (the Firestore merge reason, as
      `edits`). A record with no flags set is not representable as meaningful — `formatIsEmpty`
      helper drives the drop-on-clear rule.
- [x] 1.4 `libs/core` — `ResumePresentationSchema` + `PutPresentationRequestSchema` gain optional
      `style` and `formats`. Optional is what keeps every #29 presentation parsing.
- [x] 1.5 `libs/core` — `template.spec.ts`: fonts/inks complete and system-stack only; scale
      bounds enforced both ways; unknown font/ink refused; duplicate format paths refused; an
      empty-flag format dropped; a #29-era presentation (no style, no formats) still parses.

## 2. The document (`apps/web`)

- [x] 2.1 `apps/web` — `harvard.css`: every size expressed against a `--h-scale` multiplier and
      every colour against `--h-ink`/`--h-font`, so the stylesheet stays the one definition and a
      style is three custom properties on the root.
- [x] 2.2 `apps/web` — `HarvardDocument`: accept `style`, set the custom properties on the template
      root only. No node receives a style. Mark each top-level block `data-block` for pagination.
- [x] 2.3 `apps/web` — the three editable nodes accept `bold` / `align` / `ink`, mapping them to
      fixed class names and one `--f-ink` variable. No `style`, no `className` prop.
- [x] 2.4 `apps/web` — `template-node.css`: `is-bold` / `is-left|center|right` / `--f-ink` rules.

## 3. Pagination (`apps/web`)

- [x] 3.1 `apps/web` — `usePagination`: measures `[data-block]` elements against the usable page
      height and returns the top-margin each needs to avoid straddling a boundary. Re-measures on
      resize and when the style changes. Pure measurement — no state is written.
- [x] 3.2 `apps/web` — `PagedSheet`: renders inert absolutely-positioned sheets **behind** a single
      continuous flow, applies the offsets to the flow's blocks, and numbers the pages. Content is
      never re-parented (design decision 5), so Craft nodes never remount. The template root goes
      **transparent inside the flow** — its own white background would otherwise run straight through
      the gaps and hide the very boundaries this exists to show; the sheets are the paper.
- [x] 3.3 `apps/web` — `designer.css` / `harvard.css`: sheet, gap, page-number and print rules —
      on paper the sheets and gaps disappear and the browser paginates.

## 4. The toolbar (`apps/web`)

- [x] 4.1 `apps/web` — `FormatToolbar`: document group (typeface select, ink swatches, scale
      −/value/+) and field group (bold, alignment segmented control, ink). Reads the catalogs from
      `@cvgs/core`. Accessible: real buttons, `aria-pressed`, labelled groups.
- [x] 4.2 `apps/web` — field controls disabled with nothing selected and reflecting the selected
      field's current formatting.
- [x] 4.3 `apps/web` — `toolbar.css` / `paged.css`: professional, compact, token-styled; sticky
      above the canvas. Each stylesheet is imported by the component that needs it, so a surface
      rendering a toolbar or a paged document cannot forget to bring its styling.

## 5. Wiring (`apps/web`)

- [x] 5.1 `apps/web` — `useDesignerState`: hold `style` and `formats`, include them in the saved
      presentation and in the dirty comparison, and carry them across a template switch.
- [x] 5.2 `apps/web` — `TemplateEditor`: expose the selected node's path to the toolbar and apply
      formatting changes through Craft's `setProp` on that node.
- [x] 5.3 `apps/web` — `TemplateDocument` (read-only) renders stored style + formats, so a saved
      resume looks the same outside the designer.
- [x] 5.4 `apps/web` — `DesignResume`: toolbar above the canvas; existing save/print bar unchanged.

## 6. Tests (`apps/web`)

- [x] 6.1 `apps/web` — `nodes.spec.tsx`: the lock, redefined — no style/className/dimension prop;
      `align`/`ink` are enum-typed; still no canvas, still no drag handle.
- [x] 6.2 `apps/web` — formatting: bold applies to the whole field; clearing removes the record;
      an untouched document stores no formats; formatting survives a template switch; copy-out text
      is byte-identical formatted vs unformatted.
- [x] 6.3 `apps/web` — style: font/ink/scale reach the document root as custom properties; an
      out-of-range scale cannot be produced by the control; absent style renders template defaults.
- [x] 6.4 `apps/web` — pagination: one sheet for short content, more for long; a block that would
      straddle is pushed; repagination writes nothing and marks nothing dirty; content renders in
      full when unmeasured.
- [x] 6.5 `apps/web` — toolbar: field controls disabled with no selection, active state reflects
      the selected field, changing formatting marks the document dirty.

## 7. Close-out

- [x] 7.1 Repo — `nx sync:check`, `nx format:check`, `nx run-many -t lint typecheck test build`.
- [x] 7.2 `openspec` — `openspec validate resume-document-formatting --strict`.
- [x] 7.3 `openspec` — ROADMAP: insert at 30, renumber `resume-pdf-export` → 31 and
      `latex-render-service` → 32 in the same edit.
