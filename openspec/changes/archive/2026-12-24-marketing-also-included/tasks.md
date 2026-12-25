# Tasks — marketing-also-included

## 1. Copy and markup

- [x] 1.1 `INCLUDED` in `content.ts`, its Spanish in `content.es.ts`, `SiteCopy.included` in `locale.ts`
- [x] 1.2 `renderIncluded(catalog, copy)` in `render.ts`, wired in `vite.config.mts`; the band in both `index.html`

## 2. Style

- [x] 2.1 `.inc-list` / `.inc` cards and their mocks in `site.css`

## 3. Verify

- [x] 3.1 `render.spec.ts`: page order includes the band; the language count comes from the catalog
- [x] 3.2 `pnpm nx run-many -t test,typecheck,lint -p marketing` and `pnpm nx format:check`
- [x] 3.3 Looked at it rendered, desktop and phone, both locales
