## 1. The catalogs (`libs/core`) — framework-free, depends on nothing

- [x] 1.1 `DENSITIES` — named multipliers on the template's vertical rhythm (`tight` / `normal` /
      `roomy`), the way `SCALE_*` multiplies the type scale. Named, not continuous: the useful
      positions are three, and three named values are three test cases.
- [x] 1.2 `SECTION_SPACES` — named extra space above a section (`none` / `sm` / `md` / `lg`).
      Tokens only; no measurement leaves `libs/core`.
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
- [ ] 2.2 Section spacing applied as a custom property on the section, resolved by the template.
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
- [ ] 3.2 Section spacing presented **with the section**, not in the global bar.
- [x] 3.3 Every control populated from the `libs/core` catalogs; none accepts a typed measurement or
      a free colour.
- [x] 3.4 Changes participate in the existing dirty/save rule, and are reversible by returning the
      control to its previous value.

## 4. The guarantee test (`apps/web`)

- [ ] 4.1 Enumerate the full product of typeface × scale × ink × accent × density × section spacing
      per template, and assert each satisfies that template's stated `ats` list. This is what the
      bounding is **for**; it is not possible with free values.
- [ ] 4.2 Assert no reachable combination changes a template's column structure.
- [ ] 4.3 Assert accent-on-background pairs meet a contrast threshold, so greyscale print stays
      legible.

## 5. Verification

- [ ] 5.1 `openspec validate document-styling --strict` passes.
- [ ] 5.2 `pnpm nx affected -t lint typecheck test build` passes; `format:check`, `sync:check` clean.
- [ ] 5.3 A stored presentation from before this change renders with zero pixel difference.
- [ ] 5.4 In a browser: open a section up, tighten a two-page résumé onto one page, change the
      accent, apply a theme — on both templates.
