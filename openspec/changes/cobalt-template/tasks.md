## 1. The catalog (`libs/core`)

- [x] 1.1 `libs/core` — a `cobalt` entry in `TEMPLATES` with its own description, page size and
      **its own** ATS guarantees. They state that the layout is two columns, name the sections its
      extracted text reaches first (summary, skills, education, then the work history), and state
      that it prints with background graphics disabled. They do not reuse Executive's "extracted
      text stays linear" claim, nor Meridian's "both bands are forced to print".
- [x] 1.2 `libs/core` — tests: all four templates' guarantee lists differ; Cobalt's names two
      columns and an extraction order in terms of sections; Cobalt's claims no forced print colour
      and Executive's and Meridian's do.

## 2. The shared languages predicate (`apps/web`)

- [x] 2.1 `apps/web` — `templates/skills.ts`: `isLanguages(group)` lifted out of
      `MeridianDocument.tsx` verbatim, with the comment explaining why the predicate exists at all.
- [x] 2.2 `apps/web` — `MeridianDocument.tsx` imports it; no behaviour change, and
      `meridian.spec.tsx` passes untouched. Do this before writing Cobalt, so the second template is
      written against the shared definition rather than copying a private one.

## 3. The template (`apps/web`)

- [x] 3.1 `apps/web` — `templates/cobalt/CobaltDocument.tsx`: the header — the crest, the derived
      initials, the two-line name, the right-aligned contact block — then the two-column body with
      the **rail written first**, and every section omitted rather than rendered empty.
- [x] 3.2 `apps/web` — the crest as an inline `aria-hidden` `<svg>` with a stroked, unfilled hexagon
      and the initials as real HTML text centred over it (`design.md`, decision 3). Not a
      `clip-path` fill, not a raster, not an icon font.
- [x] 3.3 `apps/web` — the same domain paths Harvard, Executive and Meridian use, so an overlay
      written under any of the four applies unchanged under the others. Asserted by test.
- [x] 3.4 `apps/web` — languages read from the shared predicate and kept out of the rail's technical
      skills; entry locations omitted; `Locations` rendered from the same `contact.location` the
      header prints (`design.md`, decision 5).
- [x] 3.5 `apps/web` — the meta line: the title in italic, a 25pt gap, then `start - end`, inline and
      wrapping as one run — not right-aligned to the column (`design.md`, decision 6).
- [x] 3.6 `apps/web` — each column marked `data-flow`; each heading `data-keep-with-next`; the rail's
      skills list and the links list `data-split`. No other pagination attribute, and no new one.

## 4. The stylesheet (`apps/web`)

- [x] 4.1 `apps/web` — `cobalt.css`: the measured geometry from `design.md` decision 7 — 50pt
      horizontal margin, 160/40/312pt columns, the header rhythm, the heading-rule-content rhythm,
      9pt body on a 14pt line — every size a multiplier on `--c-scale`.
- [x] 4.2 `apps/web` — the display face is the template's serif stack and the body face is the
      candidate's chosen `DOCUMENT_FONTS` entry (`design.md`, decision 4). **Corrected against the
      measurement:** the stack was Georgia first, and Georgia is 26% wider per cap than the
      reference's face — "Professional Summary" came out 187pt in a 160pt rail and wrapped. Now
      `Cambria, 'Times New Roman', Times, serif`, the two narrowest a system stack reaches, with
      Georgia deliberately excluded rather than left as a fallback that would silently reproduce
      the break. See `design.md`, decision 4.
- [x] 4.3 `apps/web` — the sampled palette: `--c-accent` `#1f58bc`, `--c-ink` `#252525`, rules
      `#e9e9e9`. The heading underline and the header hairline are `border-bottom`, not backgrounds.
- [x] 4.4 `apps/web` — **no `background` on any printed element and no `print-color-adjust`
      anywhere** (`design.md`, decision 2). The vertical text box stays the canvas's 36pt while the
      horizontal margin is the measured 50pt; the asymmetry is deliberate (decision 7).
- [x] 4.5 `apps/web` — `--c-accent` and `--c-density` resolved from the document style when it
      carries them, defaulting to the template's own values, following the pattern
      `document-styling` (#36) establishes for the other templates (`design.md`, decision 10).

## 5. Tests

- [x] 5.1 `apps/web` — `cobalt.spec.tsx`: every section renders; an absent one is omitted; the
      initials follow the name and are not editable; the crest has no accessible name and does not
      change the extracted text; each heading carries a rule spanning its own column; languages
      leave the rail; `Locations` and the contact block render one field; no table and no raster
      image; the same domain paths as Harvard.
- [x] 5.2 `apps/web` — the **rail is written first**: every rail section precedes the first
      main-column section in document order, and the rail is the left grid track — the two
      assertions together are what the reading-order requirement means.
- [x] 5.3 `apps/web` — the stylesheet guarantee, asserted against the file: `cobalt.css` contains no
      `background` on a printed element and no `print-color-adjust`. Plus: the change touches
      neither `pagination.ts` nor `PagedSheet.tsx` (`design.md`, decision 8).
- [x] 5.4 `apps/web` — the catalog entry's guarantees asserted against what the renderer does, not
      merely against each other.
- [x] 5.5 `apps/web` — `meridian.spec.tsx` still passes with the rail-first rewrite of the
      reading-order requirement in force: Meridian's main column is also its leading column, so the
      generalised rule is satisfied without a code change.

## 6. The chooser (`apps/web`)

- [x] 6.1 `apps/web` — `CobaltThumb`: the crest, the two name lines, and a body split with the
      **narrow track on the left** — the three things that distinguish it at 5rem, and nothing else.
      With no band to carry it, the miniature has to earn its distinctiveness from structure
      (`design.md`, decision 2).
- [x] 6.2 `apps/web` — registry and thumbnail entries, so the totality tests over `TemplateId` stay
      satisfied.

## 7. Close-out

- [x] 7.1 Repo — `pnpm nx format:check`, `pnpm nx run-many -t lint typecheck test build`.
- [x] 7.2 `openspec` — `openspec validate cobalt-template --strict`.
- [x] 7.3 `openspec` — ROADMAP: a row at 46 in Phase 6.5, `latex-render-service` renumbered 46 → 47
      in the same edit.
- [x] 7.4 Verified against the reference **by measurement, not by eye**. Rendered in Chrome and
      probed for **baselines and glyph ink** rather than element boxes — a box sits a half-leading
      above its ink, so a box-based check would have reported every rhythm correct while none of it
      was. Result table in `design.md` decision 7: every metric within a point except the heading's
      cap height, which is the face trade-off in decision 4. **Five things were wrong on the first
      render and were corrected against the measurement**, not adjusted until they looked right:
      the display stack (4.2), the header padding (26 → 25pt), the body's top padding
      (23.5 → 22pt), the heading's bottom margin (8.5 → 6.5pt), and the section gap
      (20 → 16.5pt, which was 3.4pt too open).
- [ ] 7.5 **NOT DONE — needs the running app.** Verify in the real editor, not only in a static
      render: open a two-page resume, confirm each column breaks by its own height, confirm the
      rail's skills list breaks between items rather than across the sheet gap, and Tab from the
      name through both columns to confirm the keyboard order is the page's order (`design.md`,
      decision 1). Reaching the editor needs a signed-in account and a completed run, which is not
      available here. What IS established without it: the pagination model is unit-tested over two
      flows (`pagination.spec.ts`, unchanged by this change), the template declares exactly the two
      flows and the split lists (`cobalt.spec.tsx`), and document order is asserted to equal visual
      order with no `grid-column` or `order` override — which is what makes Tab order the page's
      order. **#45's two paginator defects were invisible until this step**, so this is a real gap
      and not a formality.
- [x] 7.6 Verified that **nothing in the document paints a background at all**, which is the
      stronger form of the guarantee and is checkable without a printer: in the live Chrome render,
      every element's computed `background-color` is transparent — 0 painted backgrounds across the
      whole document — and `cobalt.spec.tsx` fails if either `background` or `print-color-adjust`
      ever appears in the stylesheet. A document with no background cannot lose anything when
      background graphics are disabled.
- [ ] 7.7 **NOT DONE — needs a printer.** Print the document with background graphics disabled and
      confirm on paper: the crest strokes, both hairline weights, every heading rule, and every
      bullet marker. 7.6 establishes that nothing _can_ be lost; only paper establishes that the
      2pt `#e9e9e9` rules are actually visible on it, which is the risk `design.md` records.
