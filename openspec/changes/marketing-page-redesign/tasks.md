# Tasks — marketing-page-redesign

Every task is in **apps/marketing** unless stated otherwise. No task touches
`libs/ui-tokens`, `libs/core`, `apps/web`, or `apps/api`.

## 1. Typography and the local token layer

- [x] 1.1 (apps/marketing) Replace the Google Fonts `<link>` in `index.html`:
      request `Poppins` at 400/500/600/700 with `display=swap`, and remove
      `Plus Jakarta Sans` and `Source Serif 4`. Update the comment above it to
      say why this surface diverges from `libs/ui-tokens`.
- [x] 1.2 (apps/marketing) In `src/site.css`, after the token import, override
      `--font-sans` and `--font-display` to Poppins with a full fallback stack,
      and add the `--m-*` local tokens from `design.md` D2 with the contrast note
      on `--m-grounded`.
- [x] 1.3 (apps/marketing) Retune the display scale for Poppins' wider set:
      hero `h1`, section `h2`, and `.plan__amount`.

## 2. The surface treatment

- [x] 2.1 (apps/marketing) Radii: cards and panels move to `--m-r-card` /
      `--m-r-panel`; pills stay `--radius-full`. Buttons take the reference's
      soft-rectangle radius rather than a full pill.
- [x] 2.2 (apps/marketing) `.btn--primary` becomes `--m-ink`; `.btn--secondary`
      becomes a ghost button (transparent, hairline, ink label).
- [x] 2.3 (apps/marketing) Sections stop being separated by `border-top` rules
      and are separated by ground/panel alternation instead; masthead and footer
      restyled to match.
- [x] 2.4 (apps/marketing) Footer becomes three labelled columns (Product,
      Company, Legal) over a baseline row, from one centred stack.

## 3. Narrative re-order

- [x] 3.1 (apps/marketing) Move the comparison figure out of `.hero` into the
      problem section as its proof; keep the `data-compare*` hooks and the inline
      script byte-for-byte so progressive enhancement is unchanged.
- [x] 3.2 (apps/marketing) Hero gains the audit strip as its illustration, and
      the headline/lede/actions are rewritten to lead with the visitor's problem.
- [x] 3.3 (apps/marketing) Add the capability grid: four cards, product language.

## 4. The three demonstrated features

- [x] 4.1 (apps/marketing) Add `STEPS`-style content and a `renderShowcase()` to
      `src/render.ts` + `src/content.ts` for the three blocks, each with a title,
      a badge, one caption sentence, and its illustration's `aria-label`.
- [x] 4.2 (apps/marketing) Illustration 1 — the posting split into requirements,
      with must-have / nice-to-have tags and a match state per row.
- [x] 4.3 (apps/marketing) Illustration 2 — one interview question with the
      candidate's own words as the answer, and the grounded marker.
- [x] 4.4 (apps/marketing) Illustration 3 — the audit: two grounded rows and one
      "still missing", reusing the existing `.audit` semantics.
- [x] 4.5 (apps/marketing) Wire `<!--SHOWCASE-->` into `vite.config.mts`'s
      `transformIndexHtml` alongside the existing replacements.

## 5. Copy

- [x] 5.1 (apps/marketing) Rewrite hero, problem, capability and closing copy in
      `index.html` / `src/content.ts` to sell the outcome, under the standing
      rule that every claim maps to product behaviour.
- [x] 5.2 (apps/marketing) Verify no testimonial, customer, count or rating
      entered the page.

## 6. Verification

- [x] 6.1 (apps/marketing) Extend `src/render.spec.ts`: the showcase renders all
      three blocks with captions and labels; the page requests no font family its
      stylesheet does not set; the served HTML carries no `Source Serif`.
- [x] 6.2 (apps/marketing) `pnpm nx run marketing:test` and
      `pnpm nx run marketing:build` pass; confirm the built `dist/index.html`
      still contains every plan name, the FAQ answers, and the JSON-LD.
- [x] 6.3 (workspace) `pnpm nx run-many -t lint` for the affected project and
      the workspace Prettier check pass.
