# Tasks — marketing-production-hardening

- [x] 1.1 (apps/marketing) Download the `latin` and `latin-ext` Poppins woff2
      files for the four weights into `public/fonts`; drop `devanagari`.
- [x] 1.2 (apps/marketing) Add `src/fonts.css` with the `@font-face` rules and
      `font-display: swap`; import it from `site.css`.
- [x] 1.3 (apps/marketing) Remove the Google Fonts link and preconnects from all
      nine pages; preload the two above-the-fold faces with `crossorigin`.
- [x] 2.1 (apps/marketing) Render a 1200×630 social card per language from the
      site's own type and colour; ship both in `public/`.
- [x] 2.2 (apps/marketing) Emit `og:image` (absolute, with dimensions and alt)
      and `twitter:card` from the hreflang renderer, so every page gets them.
- [x] 2.3 (apps/marketing) Add the missing `og:*` block to the legal and
      affiliate pages in both languages.
- [x] 3.1 (firebase.json) Cache headers: immutable for `/assets/**` and
      `/fonts/**`, `must-revalidate` for HTML, one hour for sitemap and robots.
- [x] 3.2 (firebase.json) Security headers: `default-src 'none'` CSP, HSTS,
      `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- [x] 3.3 (firebase.json) `trailingSlash: false` beside `cleanUrls`.
- [x] 4.1 (apps/marketing) Add a `noindex` 404 page and its build input.
- [x] 4.2 (apps/marketing) Add `lastmod` to every sitemap entry.
- [x] 5.1 (apps/marketing) Correct the privacy pages in both languages: no
      third-party requests at all.
- [x] 6.1 (apps/marketing) Tests: no external origin on any page; declared faces
      exist and are latin-only; absolute social images that exist; the cache and
      security header contract; the 404 is noindex.
- [x] 6.2 `nx affected -t lint typecheck test build`, `format:check` and
      `sync:check` pass.
