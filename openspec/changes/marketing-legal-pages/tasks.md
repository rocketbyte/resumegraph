# Tasks — marketing-legal-pages

Every task is in **apps/marketing**. Nothing in this change touches `libs/core`,
`libs/agents`, `apps/api` or `apps/web`.

## 1. The pages

- [x] 1.1 (apps/marketing) Add `privacy.html`: what is collected, what it is used
      for, the named sub-processors and what each receives, the observability
      boundary as enforced, retention and deletion **as they exist today**, and
      the statement that the marketing site sets no cookies and runs no script.
- [x] 1.2 (apps/marketing) Add `terms.html`: what the service is, accounts,
      allowances and billing, the grounding guarantee, ownership of the output,
      acceptable use, the absence of any outcome promise, and changes to the
      terms.
- [x] 1.3 (apps/marketing) Both pages carry a "last updated" date and the
      unreviewed-draft note is tracked in the proposal, not printed on the page.

## 2. Wiring

- [x] 2.1 (apps/marketing) Teach `vite.config.mts` the two extra HTML inputs, and
      confirm `transformIndexHtml` leaves a page with no placeholders untouched
      while still resolving `%APP_URL%`.
- [x] 2.2 (apps/marketing) Add a Legal column to the footer and link both pages;
      the footer is rendered from `FOOTER_COLUMNS`, so this is data.
- [x] 2.3 (apps/marketing) Both pages get the site masthead and footer, so a
      visitor can reach the rest of the site and the other document.
- [x] 2.4 (apps/marketing) Add both URLs to `public/sitemap.xml`.

## 3. Style

- [x] 3.1 (apps/marketing) A `.legal` prose block in `site.css` — one measure,
      the page's own type scale, no new tokens.

## 4. Verification

- [x] 4.1 (apps/marketing) Tests: both pages build; every page links both
      documents; neither page contains a `<script>` or a `<form>`; the model
      provider is named in the privacy policy.
- [x] 4.2 (apps/marketing) `pnpm nx run-many -t test lint build --projects=marketing`
      and the workspace Prettier check pass.
