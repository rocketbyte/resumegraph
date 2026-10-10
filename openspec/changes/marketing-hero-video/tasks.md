# Tasks — marketing-hero-video

## 1. Media (apps/marketing)

- [x] 1.1 Encode `public/media/demo-v1-1080.mp4` and `demo-v1-720.mp4` (H.264/AAC, faststart) and `demo-v1-poster.jpg` from the source recording

## 2. Markup, style and script (apps/marketing)

- [x] 2.1 `HERO_VIDEO` in `content.ts`; `SiteCopy.heroVideo` in `locale.ts`, English only
- [x] 2.2 `renderHeroVideo` and `renderHeroFigure` in `render.ts`; `vite.config.mts` renders the figure
- [x] 2.3 Hero frame, docked corner player and close button in `site.css`
- [x] 2.4 Play-on-load and docking in the page script, identical on every page

## 3. Hosting (firebase.json)

- [x] 3.1 `media-src 'self'` and the new script hash in the marketing CSP; `/media/**` cached immutable

## 4. Verify (apps/marketing)

- [x] 4.1 `render.spec.ts`: English hero carries the video with poster and both sources that exist in `public/`; Spanish keeps the markup demo; CSP allows `media-src 'self'`
- [x] 4.2 `pnpm nx run-many -t test,typecheck,lint -p marketing` and `pnpm nx format:check`
- [x] 4.3 In a browser: plays on load, docks while scrolling, closes, returns to the hero; 390px and 1440px widths
