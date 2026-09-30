# Tasks — marketing-hero-demo

## 1. Copy

- [x] 1.1 `HERO_DEMO` in `content.ts` (accounting candidate, invented), and its Spanish in `content.es.ts`
- [x] 1.2 `SiteCopy.heroDemo` in `locale.ts`, replacing `documentMock`
- [x] 1.3 H1 carries "resume" / "currículum"; English secondary CTA "Watch it work"

## 2. Markup and style

- [x] 2.1 `renderHeroDemo` in `render.ts` replaces `renderDocumentMock`; `<!--HERO_DEMO-->` in both `index.html`
- [x] 2.2 Scenes, step rail, score and reduced-motion / hover-pause rules in `site.css`
- [x] 2.4 Full-screen hero; first scroll lands on the next section (page script + CSP hash)
- [x] 2.3 Light split band with the slanted panel; the Rewrite scene; Executive template in the last scene

## 3. Verify

- [x] 3.1 `render.spec.ts`: the demo renders in both locales, is `role="img"` with a label, carries all five steps in order, ends on an ATS-safe template, and repeats the rewrites word for word in the resume, and adds no script
- [x] 3.2 `pnpm nx run-many -t test,typecheck,lint -p marketing` and `pnpm nx format:check`
- [x] 3.3 Look at the built page at desktop and 320px widths
- [x] 2.5 Open the loop on the finished resume; show PDF / cover letter / translate actions in its window
