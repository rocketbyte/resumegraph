## 1. Per-template miniatures (`apps/web`)

- [x] 1.1 `apps/web` — `templates/harvard/HarvardThumb.tsx`: a centred name bar, a full-width rule,
      then alternating heading rules and body lines. One column, because that is Harvard's claim.
- [x] 1.2 `apps/web` — `templates/executive/ExecutiveThumb.tsx`: a navy band with a monogram square,
      then a heading and a two-column body block — the two things that make it not Harvard.
- [x] 1.3 `apps/web` — `thumbnails.ts`: `Record<TemplateId, ComponentType>`, so a catalog entry with
      no miniature is a type error. Kept out of `registry.ts` on purpose: the chooser must not have
      to import both Craft.js documents to draw a 5rem picture.
- [x] 1.4 `apps/web` — `thumbnails.css`: paper colours, not design-system tokens. A miniature of a
      document is showing paper; a dark thumbnail in dark mode is showing something else.
- [x] 1.5 `apps/web` — test: the thumbnail map and `TEMPLATES` name exactly the same templates.

## 2. The compact chooser (`apps/web`)

- [x] 2.1 `apps/web` — `TemplateRail.tsx`: each card renders its own template's miniature, its name,
      the selected mark and the badge. The page size leaves the card.
- [x] 2.2 `apps/web` — the description block states the selected template's page size, once.
- [x] 2.3 `apps/web` — the ATS guarantees become a native `<details>`, closed by default and
      labelled with what it contains — keyboard operable and announced as a disclosure without work.
- [x] 2.4 `apps/web` — `designer.css`: rail narrowed to 13rem, cards in an `auto-fill` grid that
      settles at two per row, miniature holding `8.5 / 11`.

## 3. Tests (`apps/web`)

- [x] 3.1 `apps/web` — `TemplateRail.spec.tsx`, new: the rail rendered on its own, without an
      `<Editor>`. This is the gap that let two identical miniatures ship.
- [x] 3.2 `apps/web` — test: the two offered templates render different miniatures.
- [x] 3.3 `apps/web` — test: no card carries the page size; the description block does.
- [x] 3.4 `apps/web` — test: the guarantees are closed by default and list the selected template's
      guarantees when opened.
- [x] 3.5 `apps/web` — test: choosing a card reports the template it depicts.
- [x] 3.6 `apps/web` — `EditResume.spec.tsx`: the reading-order assertion updated to
      chooser → description → disclosure, and still asserted as an order rather than a presence.

## 4. Verification

- [x] 4.1 `openspec validate compact-template-rail --strict` passes.
- [x] 4.2 `nx affected -t lint typecheck test build` passes; `format:check` and `sync:check` clean.
- [x] 4.3 The editor opened in a browser: both miniatures recognisable as their documents, the
      chooser two-up, description and guarantees visible without scrolling.
