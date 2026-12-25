## 1. Prepare

- [x] 1.1 `apps/marketing`: before editing, save full-page screenshots of the English and Spanish home pages at 360, 768 and 1440 px wide with reduced motion on, as the layout to compare against

## 2. Build

- [x] 2.1 `apps/marketing`: add failing tests to `render.spec.ts`: the entrance sits inside both the `prefers-reduced-motion: no-preference` and `@supports (animation-timeline: view())` blocks, even steps reverse the direction, and no later rule cancels it
- [x] 2.2 `apps/marketing`: in `site.css`, add the card's `view-timeline`, the direction property and one shared `@keyframes` for `.story__copy` and `.story__shot`, with the shorter distance below 62rem, and clip `.story__stack` horizontally
- [x] 2.3 `apps/marketing`: remove `shot-rise`, `card-land`, the sticky block and the overrides that cancel them, and correct the comments that describe sticky cards in `site.css` and above `renderStory` in `render.ts`

## 3. Verify

- [x] 3.1 `apps/marketing`: in a real Chromium, for both languages at 360 and 1440 px, scroll through the story and check each step's side, that text and screen share one offset, that it is at rest by the window's centre, and that the page is never wider than the window; save a mid-entrance screenshot of each step
- [x] 3.2 `apps/marketing`: open `/#tailoring` directly, and open the page with scripting disabled; in both, the steps can be read
- [x] 3.3 `apps/marketing`: with reduced motion on, repeat the screenshots from 1.1 and compare; the layout is unchanged and nothing moves on scroll
- [x] 3.4 `apps/marketing`: check the page in a browser without scroll-driven animation, or with the `@supports` block removed for the test; every step is visible
- [x] 3.5 `apps/marketing`: `pnpm nx affected -t lint typecheck test build` and `pnpm nx format:check` pass, including the page's weight budget
- [x] 3.6 `openspec validate marketing-story-slide-in --strict` passes, and the ROADMAP row is updated
