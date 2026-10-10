# Tasks — marketing-copy-seo

## 1. Copy (apps/marketing)

- [x] 1.1 Hero, section headings, proof body and closing line in `index.html` and `es/index.html`
- [x] 1.2 The AI question in `faqEntries` (`content.ts`) and its Spanish (`content.es.ts`)

## 2. SEO (apps/marketing)

- [x] 2.1 `VideoObject` in the English home page's structured data, from `HERO_VIDEO`
- [x] 2.2 Start the walkthrough on `load`; page script identical on every page; hash in `firebase.json`
- [x] 2.3 Template card heading holds the name only (`render.ts`, `site.css`)

## 2b. Spanish walkthrough (apps/marketing)

- [x] 2.4 `heroVideo` in `content.es.ts` (same files, Spanish labels, "video en inglés"); `VideoObject.inLanguage` from the video, not the page

- [x] 2.5 The docked player rides up with the footer instead of covering it (`--dock-lift` from the page script; hash in `firebase.json`)

- [x] 2.6 Copy pass: no em dashes in page prose, standard terms kept, eyebrow "Built for professionals"
- [x] 2.7 Plus Jakarta Sans self-hosted in place of Inter (`fonts.css`, `site.css`, every page's preload)
- [x] 2.8 "Recommended" / "Recomendado" on the featured plan (`ui.recommended`)
- [x] 2.9 Dock only when scrolled past (page script, hash); 46vw corner player under 40rem

## 3. Verify (apps/marketing)

- [x] 3.1 `render.spec.ts`: VideoObject present and pointing at shipped files; card heading is the name; FAQ count
- [x] 3.2 `pnpm nx run-many -t test,typecheck,lint,build -p marketing` and `pnpm nx format:check`
- [x] 3.3 Re-run the SEO audit on the built pages; look at the hero at 1440px and 390px
