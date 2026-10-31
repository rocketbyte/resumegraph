# marketing-site-refresh

## Why

The site still sells a resume tailor. The product is now a whole job search: a board, a calendar
with interview rounds, reminders, insights, skills assessments, cover letters and a career profile.
The site says little about most of it, wears the old font, and shows the product only through mocks
and one video. A visitor should understand all of it within one scroll, and search engines should
find a page for each thing people search for.

## What Changes

- **A scroll story built on real screenshots.** The hero screenshot grows to fill the screen, then
  stays pinned while chapters explain the board, reminders, calendar, tailoring, cover letters and
  assessments. CSS only, with a plain stacked page wherever scroll animation is missing.
- **One sample candidate.** Every screen shows one invented accountant, including one application in
  Accepted, marked as sample data. The screenshots are captured from the running app.
- **The new look.** Nunito, the soft tokens and the calm ground, replacing Plus Jakarta Sans.
- **The buddy, twice.** Beside the hero and at the closing call. Never near money.
- **The plans, from the catalog.** Applications, calendar and reminders are free. Free holds 2
  matched resumes or cover letters and 3 assessments; Pro has unlimited assessments.
- **Search.** New titles, descriptions and headings on every page, new assessment and calendar
  pages, `SoftwareApplication` data without ratings, image alt text and an image sitemap.
- **No account to start.** Every primary action goes to `/try` or `/try/tailor`, which exist.
- **Images are allowed, under a budget.** This retires "the site ships zero images".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `marketing-site`: the page's structure, images, scroll story and search coverage.
- `design-system`: where the buddy may appear.

## Impact

- `apps/marketing`: `index.html`, `render.ts`, `locale.ts`, `content.ts`, `content.es.ts`,
  `site.css`, `fonts.css`, `site-files.ts`, `vite.config.mts`, `render.spec.ts`,
  `public/media`, and the example shells.
- **Depends on `assessment-plan-allowance` (#149).** Its plan lines must be live first.
- `tools/`: a seed and capture script for the screenshots. It runs the local stack with the canned
  model and spends nothing.
- `docs/design-system.md`, `.claude/skills/landing-cro/SKILL.md`: the buddy and image rules.
- **Boundaries hold.** Marketing imports no app code. The buddy reaches the site as static SVG
  exported from the drawing, and CSS keeps its motion.
- **Personal data.** None. The sample candidate and every company are invented, and the seed account
  is a local emulator account that is never deployed.
- **Core Web Vitals.** The hero image is the LCP element, so it is preloaded and sized. Every other
  image is lazy and has fixed dimensions.

## Non-goals

- Testimonials, ratings, user counts, logo walls or countdowns.
- Changing what a cover letter costs: Free keeps 2 resumes or letters in total.
- A second script, an animation library or a video player beyond the existing walkthrough.
- Promising interviews or offers. The Accepted card shows the board, not a result.
