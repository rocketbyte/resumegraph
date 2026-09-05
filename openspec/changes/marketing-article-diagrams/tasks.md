## 1. Vocabulary and motion grammar (apps/marketing)

- [ ] 1.1 In `apps/marketing/src/site.css`, add the figure container and the shared layout primitives — `.fig`, `.fig__row`, `.fig__block`, `.fig__chip`, `.fig__rule` — on existing tokens only, no new colour or spacing values.
- [ ] 1.2 In `apps/marketing/src/site.css`, write the resting styles so each primitive's default appearance is its **final explanatory state** (design decision 2). Nothing here may depend on an animation having run.
- [ ] 1.3 In `apps/marketing/src/site.css`, add the shared `@keyframes` for the two motion modes — settle-once and slow-loop-with-pause — animating `transform` and `opacity` only.
- [ ] 1.4 In `apps/marketing/src/site.css`, add the fourth `prefers-reduced-motion: reduce` block, matching the shape of the three that exist. It sets `animation: none` and restates no geometry.

## 2. Renderer and labels (apps/marketing)

- [ ] 2.1 In `apps/marketing/src/blog.ts`, add `FIGURE_LABEL: Record<Locale, Record<ArticleKey, string>>` — the accessible name per article per locale, each describing what the figure shows rather than that a figure exists.
- [ ] 2.2 In `apps/marketing/src/render.ts`, add `renderArticleFigure(key, locale)` to the illustrations section, under a doc comment matching the neighbouring mocks. It emits `role="img"` with the label from 2.1 and `aria-hidden` on every internal element.
- [ ] 2.3 In `apps/marketing/src/render.ts`, call it from `renderArticle` between the lede and the body.

## 3. The seven figures (apps/marketing)

- [ ] 3.1 `ats-format` — a two-column layout read straight across, the two columns interleaving into one scrambled line. Settle-once.
- [ ] 3.2 `sections` — blocks reordering into the order a screener expects. Settle-once.
- [ ] 3.3 `impact` — a flat bullet gaining a number and a result. Settle-once.
- [ ] 3.4 `keywords` — terms travelling from a posting into a resume and matching on arrival. Slow loop.
- [ ] 3.5 `dates-voice` — a ragged date column resolving into one consistent format. Settle-once.
- [ ] 3.6 `length` — page count settling against the relevance it carries. Resolve the open question first: whether this figure must show the article's disagreement with its sources rather than a single answer.
- [ ] 3.7 `six-seconds` — a scan path as resting points a marker moves between, resolving the open question of whether it reads without a drawn curve. If it does not, change what the figure shows; do not add an SVG exception.

## 4. Tests (apps/marketing)

- [ ] 4.1 In `apps/marketing/src/render.spec.ts`, assert figure-per-article in both directions — every article has exactly one figure, every figure has an article — so a new rulebook dimension fails rather than ships bare.
- [ ] 4.2 Assert the accessible name is present, non-empty, and distinct per article in both locales; a name missing in one locale names the article and the locale.
- [ ] 4.3 Assert the figure sits after the lede and before the first body `<h2>`.
- [ ] 4.4 Assert the existing one-script-per-page guarantee still holds and script bodies stay byte-identical across all fourteen pages.
- [ ] 4.5 Assert no page gained an inline `style` attribute or `<style>` element, and no `<img>` was introduced.
- [ ] 4.6 Assert the reduced-motion rendering keeps the figure and its explanatory state — the resting styles from 1.2 are the state under test.
- [ ] 4.7 Assert the ≤ 1.5 KB gzipped per-article budget against built output, failing with the page name and measured size.

## 5. Verification and close-out

- [ ] 5.1 Run `pnpm nx run-many -t build test lint typecheck --projects=marketing` and `pnpm nx format:check`; all green.
- [ ] 5.2 Check each of the fourteen built pages renders its figure, and read all seven against their article's own claims — particularly `length`, which disagrees with some of its sources.
- [ ] 5.3 Confirm the built site still ships no raster asset and no new network request per article.
- [ ] 5.4 Run `openspec validate marketing-article-diagrams --strict` and confirm it passes.
