# Tasks — marketing-career-profile-story

## 1. Problem section

- [x] 1.1 `fix` / `example` on each problem (both locales), `problemFix` label
- [x] 1.2 `renderProblem` shows the step tags and the demo's before-and-after; bridge line in both `index.html`

## 2. Career profile band

- [x] 2.1 `CAREER_PROFILE` copy (both locales) and `renderCareerProfile`, wired in `vite.config.mts`
- [x] 2.2 The band after the proof in both `index.html`; styles in `site.css`

## 3. Search and measurement

- [x] 3.1 Title, description, problem lede, step 1 and `DESCRIPTION` use "tailor" / "job description"
- [x] 3.2 `featureList` in the structured data, languages from the catalog
- [x] 3.3 Template papers: section names as text, not `h4`
- [x] 3.4 `?from=` on every generic app link (24 pages, footer columns)
- [x] 3.5 Social cards regenerated in both locales

- [x] 3.6 Articles link to two related articles and the home steps; problems link to their guides
- [x] 3.7 `/es/#precios` → `/es#precios`; a crawl of the build finds no broken or non-canonical links

## 4. Verify

- [x] 3.1 `render.spec.ts`: page order includes the band; every problem names demo steps that exist
- [x] 3.2 `pnpm nx run-many -t test,typecheck,lint -p marketing` and `pnpm nx format:check`
- [x] 3.3 Looked at both sections rendered, desktop and phone, both locales
