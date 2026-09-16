## 1. The catalogs (`libs/core`) — framework-free, depends on nothing

- [x] 1.1 `DENSITIES` — named multipliers on the template's vertical rhythm (`tight` / `normal` /
      `roomy`), the way `SCALE_*` multiplies the type scale. Named, not continuous: the useful
      positions are three, and three named values are three test cases.
- [x] 1.2 `SECTION_SPACES` — named extra space above a section. **Widened** from four presets
      (`none` / `sm` / `md` / `lg`) to a scale of FIFTHS of the template's own spacing unit, up to 200 (`none`, `s0_2` … `s200`; first twenty, raised so a gap can reach well past 500px), because the control became a drag: four stops read as a
      switch, and whole steps still jumped where a candidate wanted to nudge. Still tokens, still
      finite, still enumerable — the number counts the template's unit and no measurement leaves
      `libs/core`. Each template's unit is a fifth of its own section gap, so 200 steps is forty gaps, roughly 530px to 880px depending on the template. Nothing migrates: no control had ever written a
      spacing, so no stored document can name the old ids.
- [x] 1.3 `RESUME_SECTIONS` — the fixed section ids spacing can be keyed by. No composition model
      and no identity scheme, so this stays independent of #37.
- [x] 1.4 `accent` on `DocumentStyleSchema`, typed `InkIdSchema` — the **existing** palette, already
      vetted for greyscale print. Optional; absent means the template's own.
- [x] 1.5 `density` on `DocumentStyleSchema`. Optional; absent means the template's own.
- [x] 1.6 `SectionSpacingSchema` + `ResumeSectionSpacingSchema` — a **list**, at most one entry per
      section, empty entries refused. Same shape and the same Firestore-merge reasoning as
      `ResumeFormatsSchema`.
- [x] 1.7 `space` on `FieldFormatSchema`, and `formatIsEmpty` updated so a format carrying only a
      cleared space is still dropped.
- [x] 1.8 `section_spacing` on `ResumePresentationSchema` and `PutPresentationRequestSchema`.
      Optional throughout, so nothing migrates.
- [x] 1.9 `THEMES` — presets bundling font, ink, accent and density, plus `applyTheme(style, id)`
      returning a new style with concrete values. The theme id is **not** part of any stored shape.
- [x] 1.10 Tests: defaults render as today; a duplicate section is rejected; an empty format is
      dropped; `applyTheme` writes values and returns a valid `DocumentStyle`; every theme's values
      exist in their catalogs.

## 2. Templates resolve the tokens (`apps/web`)

- [x] 2.1 `harvard.css` / `executive.css` — `--h-density` and `--h-accent` custom properties
      alongside the existing `--h-font` / `--h-ink` / `--h-scale`, each template assigning its own
      measurements so `roomy` can mean different things in different rhythms.
- [x] 2.2 Section spacing applied as a custom property on the section itself, added into the
      template's OWN `margin-top` rule so a gap is that template's rhythm plus what the candidate
      asked for. Margin and not padding, because space above a thing is not the thing getting
      bigger: padding grew the block's box and its selection outline with it. And no wrapper element
      — a wrapper is present in the editor and absent from the preview, so the same document
      measured differently in the two, and it made every entry an only child, which silently turned
      Harvard's `:first-of-type` rule on for every role (4pt on screen against 7pt in the PDF).
- [x] 2.5 Entry spacing from the per-path `space` format, applied above an entry — so a role can be
      separated from the one above it without opening up every role. Wired in `CollectionItems` /
      `AuthoredItems` rather than in each template, so every template that draws a collection gets it
      without knowing the feature exists.
- [x] 2.6 `--tpl-space-unit` declared by all four templates, each a fifth of its own section gap.
- [x] 2.9 A gap survives a page break, and is accurate across one. Two faults, both in how a push
      and a margin meet: the paginator wrote its push as an inline `margin-top`, which REPLACED the
      block's own margin rather than adding to it; and the block it pushes is very often a section's
      first child, whose top margin COLLAPSES into its parent's — collapsing takes the larger, so a
      section carrying a gap absorbed the push whole and the gap stopped responding once the section
      crossed onto the next sheet. The push is now the block's own margin plus the plan's offset,
      and a spaced element is `display: flow-root` so nothing can escape into it. Removing the
      guesswork also removes the correction loop's half-pixel tolerance from the common case.
- [x] 2.8 Where an entry SITS is read from the projection (`DocumentOverlayProvider`) rather than
      from the authoring capability, which only the editor mounts. The saved-résumé view and the
      export renderer were numbering entries by where they were DRAWN, so every per-path value on a
      reordered entry — its space, its bolding, its link — was read at the wrong address there.
- [ ] 2.7 **Section** handles are wired in Harvard only. The other three lay out nine sections each —
      languages, projects, a two-column rail — and `RESUME_SECTIONS` names five, so mapping their
      sections onto the stored ids is a decision per template rather than a mechanical edit. Their
      ENTRY gaps work today; their section gaps wait for that decision.
- [x] 2.3 The accent replaces the hard-coded colour on Harvard's heading rules and Executive's
      header band, keeping each template's paired foreground so white-on-navy stays legible.
- [x] 2.4 Defaults chosen so both templates render **byte-identically to today** with no style set.
      `--h-accent` defaults to `currentColor` and `--h-density` to `1`, so an unstyled document
      takes the rule colour and the rhythm it always took. Meridian and Cobalt were wired the same
      way; Cobalt already read both from birth (#46).

## 3. Controls (`apps/web`)

> **Landed in the rail, not the toolbar — and out of order.** #47 and #48 were implemented before
> this change's web tasks, so the toolbar these tasks name no longer exists: it gave up its
> formatting groups to the rail (#47) and the rail became two tabs (#48). The controls below were
> therefore built directly in the rail's **Style** tab, which is where #47's note said they would
> end up. The deviation from ascending order is recorded rather than tidied away: the surface was
> redesigned twice while this change sat unimplemented, and building the controls into a toolbar
> that was about to be deleted would have been work done to be thrown away.
>
> The **section-spacing** control is the one task still open. This change requires it to be
> presented with its section in the document rather than in a global panel, so it is not part of
> the rail and was not built with the rest.

- [x] 3.1 The rail's **Style** tab, not `FormatToolbar` — see the note above. Density as a named
      three-step control, accent as its own group drawn from the ink palette, and a theme picker
      that writes
      values.
- [x] 3.2 Section spacing presented **with the section**, not in the global bar — the gap IS the
      control. A knob BESIDE the sheet at rest, so the capability is visible without marking the
      page; the line is drawn out from it as the pointer approaches. Dragged to add steps, and
      focusable with arrow keys so it is not mouse-only. Chrome: the handle is absent from print and
      from every read-only surface, while the space it records prints.
- [x] 3.6 The knobs stand outside the paper, in one column down the left. `paged.css` reserves the
      room beside the flow — the multipage mask clips to the flow's box, so a knob on the canvas
      would have vanished on any résumé long enough to have a page break — and `fitZoom`'s clearance
      accounts for it, so zooming to "fit" fits the controls too.
- [x] 3.5 No drag position is a free value: the pointer is quantised to the catalog's own fifths, so
      what a drag can express is exactly what the enum can hold. The gap eases into each new value
      rather than jumping, since a fifth of a unit arriving instantly reads as the page flinching —
      except under the hand, where a drag has to be where the pointer is.
- [x] 3.7 The drag lasts exactly as long as the press: listeners on the window, torn down as one,
      and a released-button guard for the release this window never hears. Bound to the handle and
      leaning on pointer capture, a release outside it left the gap following an unpressed pointer.
- [x] 3.8 One step is MEASURED, not read. `getPropertyValue` on a custom property returns the
      literal `calc(…)` text rather than a length, so the drag had been using its fallback — 8px per
      step against a real unit under three, so the gap crawled at a third of the pointer and could
      not be dragged back to nothing. A probe laid out inside the zoomed sheet answers exactly, and
      in screen pixels, so the zoom needs no separate correction either.
- [x] 3.3 Every control populated from the `libs/core` catalogs; none accepts a typed measurement or
      a free colour.
- [x] 3.4 Changes participate in the existing dirty/save rule, and are reversible by returning the
      control to its previous value.

## 4. The guarantee test (`apps/web`)

- [ ] 4.1 Enumerate the full product of typeface × scale × ink × accent × density × section spacing
      per template, and assert each satisfies that template's stated `ats` list. This is what the
      bounding is **for**; it is not possible with free values. Still open, and now larger: widening
      the spacing catalog from four presets to nine steps multiplies the product it walks. The
      bounding that makes it _possible_ is unchanged, which was the condition on widening at all.
- [ ] 4.2 Assert no reachable combination changes a template's column structure.
- [ ] 4.3 Assert accent-on-background pairs meet a contrast threshold, so greyscale print stays
      legible.

## 4a. What the catalog was missing, and what the panel cost to read

Found in use, after the feature shipped.

- [x] 4a.1 `libs/core` + `libs/resume-templates` — **six typefaces were two typefaces.**
      Helvetica, Arial and Calibri are one register drawn three ways, and Georgia, Garamond and
      Times are another, so a candidate could change the NAME of their typeface without much
      changing how the document reads. Four entries added, each covering a register none of the six
      reaches: `lato` (humanist sans), `condensed` (Roboto Condensed, fits more on the page),
      `ptserif` (screen serif), `bitter` (slab). They stand in for nothing, so unlike the six they
      carry no metric obligation.
- [x] 4a.2 `libs/resume-templates` — built through the pipeline `fonts/README.md` records, not
      around it: upstream Google Fonts TTFs, variable families instanced to a static 400 and 700
      first, cut to Google's `latin` range, hinting dropped, the same nine layout features, WOFF2,
      four styles each, licences vendored. 258KB for the four.
- [x] 4a.3 `libs/resume-templates` — **the README's account of the cut was wrong.** It claimed
      "`latin` and `latin-ext` unioned"; `arimo-400.woff2` carries 230 codepoints and none at all
      from `U+0100-017F`, `U+1E00-1EFF` or `U+A720-A7FF`. Building the new four to the documented
      range instead of the real one produced a Lato five times the size of every shipped face. The
      file now records what actually ships.
- [x] 4a.4 `libs/resume-templates` — two named candidates rejected with numbers, so neither is
      re-proposed: **Roboto Slab** has no true italic and every entry ships four styles; and
      **Merriweather** cuts to 184KB a family against PT Serif's 61KB for the same screen-serif
      slot, 99KB of it `GPOS` alone.
- [x] 4a.5 `apps/web` — **the panel spent more height on prose than on controls.** Five paragraphs
      to eight rows: a lede under every heading, a hint under two groups, and a description under
      each of the four theme cards. Each explains a control the first time you meet it and repeats
      itself on every visit after. Folded behind one disclosure per section — `aria-expanded`, a
      real disclosure and not a tooltip, which is unreachable by touch and gone the moment you move
      toward what it describes.
- [x] 4a.6 `apps/web` — the rows line up. A fixed label column, so eight controls start at one
      x-position rather than five; themes four-across instead of two-up with prose; accent folded
      into the document section it shares a palette with rather than carrying a heading of its own
      for one control; emphasis and alignment on one row, since both answer how the line is set.
- [x] 4a.7 `apps/web` — each typeface is drawn in its own face in the picker. Ten names in the UI
      font is a list of words; ten names each set in the face it names is a choice that can be made
      by looking. Asserted, along with the picker offering the catalog and nothing else — derived
      from `DOCUMENT_FONTS` rather than a hardcoded list, which used to fail for the sole reason
      that a typeface had been added.

## 5. Verification

- [ ] 5.1 `openspec validate document-styling --strict` passes.
- [ ] 5.2 `pnpm nx affected -t lint typecheck test build` passes; `format:check`, `sync:check` clean.
- [ ] 5.3 A stored presentation from before this change renders with zero pixel difference.
- [ ] 5.4 In a browser: open a section up, tighten a two-page résumé onto one page, change the
      accent, apply a theme — on both templates.
