# Tasks: public-marketing-site

## 1. Tokens become a library (`design-system`, MODIFIED)

- [x] 1.1 Create `libs/ui-tokens` (`@cvgs/ui-tokens`, CSS only) tagged `scope:design` / `type:lib`,
      exporting `./tokens.css`.
- [x] 1.2 Move `apps/web/src/ui/tokens.css` into it; point `apps/web/src/styles.css` at the package.
- [x] 1.3 `eslint.config.mjs`: `scope:web` and `scope:marketing` may depend on `scope:design`;
      `scope:design` depends on nothing. Update the boundary note in `CLAUDE.md`.

## 2. The marketing app (`marketing-site`, ADDED)

- [x] 2.1 Scaffold `apps/marketing` (Vite, no framework) tagged `scope:marketing` / `type:app`.
- [x] 2.2 `renderPricing(PLANS)` — a pure function returning the pricing section's HTML, escaping
      its inputs.
- [x] 2.3 Vite `transformIndexHtml` injects it at build time, so the shipped HTML carries the
      prices as text.
- [x] 2.4 Page content, conversion-ordered: proof (before/after comparison) above the fold, the
      three failure modes it addresses, three-step how-it-works, the grounding promise with an
      example audit, pricing, FAQ, closing CTA. All CTAs to `https://app.resumegraph.io`.
- [x] 2.8 FAQ and structured data (`SoftwareApplication` + `FAQPage`) generated from one content
      module, so a rich result cannot quote an answer or a price the page no longer gives.
- [x] 2.9 `robots.txt` + `sitemap.xml`; canonical, OG/Twitter, theme-color, skip link, semantic
      headings.
- [x] 2.5 Document metadata: title, description, canonical, Open Graph / Twitter tags, theme color.
- [x] 2.6 Styling on `@cvgs/ui-tokens`; responsive; light and dark.
- [x] 2.7 Tests: rendered pricing matches the catalog for every plan; no "unlimited" claim; the
      built HTML contains the prices as text; the CTA points at the app origin.

## 3. Hosting split (`firebase-project`, ADDED)

- [x] 3.1 `firebase.json`: two hosting entries with `target: app` / `target: marketing`, each with
      its own `public` directory; SPA rewrite stays on the app only.
- [x] 3.2 `.firebaserc`: map both targets to their Hosting sites.
- [x] 3.3 `CVGS_CORS_ORIGIN` gains `https://app.resumegraph.io` (`.env.deploy` + the CI variable).
- [x] 3.4 Add `app.resumegraph.io` to the Auth authorized domains.
- [x] 3.5 CI: `deploy` publishes `hosting:app` + functions + rules, `deploy-marketing` publishes
      `hosting:marketing`, each with an explicit `--only` so neither can republish the other; a
      `changes` job routes by pushed paths and falls back to deploying both when the range cannot
      be resolved; `workflow_dispatch` forces both; PR previews target the app site.
- [x] 3.6 README: the two-target layout and the operator steps (create the site, add the DNS record).

## 4. Sequencing

- [x] 4.1 ROADMAP: insert at #23 and renumber `pii-retention-deletion` → #24,
      `template-gallery-export` → #25, `latex-render-service` → #26.
- [x] 4.2 `openspec validate public-marketing-site --strict` passes.
