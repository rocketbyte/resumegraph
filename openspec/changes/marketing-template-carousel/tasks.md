# Tasks — marketing-template-carousel

## 1. Audit the templates

- [x] 1.1 Render all 17 through the export bundle; 804 template tests pass
- [x] 1.2 Fix Executive's rule-grey ink on titles and meters (template-author; recorded in #85)

## 2. Panels

- [x] 2.1 Move previews to `gallery/previews.{en,es}.ts`; papers to `gallery/papers.ts`
- [x] 2.2 13 new layouts and 26 new candidates, from the renderings
- [x] 2.3 Styles per template in `site.css`

## 3. Carousel

- [x] 3.1 Clone, loop, pause, wrap, prev/next in the page script; CSP hash
- [x] 3.2 `.is-looping` styles; `content-visibility: auto` on panels

## 4. Verify

- [x] 4.1 One panel per catalog template, both ways; budget 12 KB; structural assertions
- [x] 4.2 `pnpm nx run-many -t build,test,typecheck,lint -p marketing resume-templates`, format
- [x] 4.3 Look at every panel rendered, and the carousel moving, pausing and wrapping
