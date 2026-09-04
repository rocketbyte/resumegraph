# Tasks — marketing-spanish-locale

Every task is in **apps/marketing**.

- [x] 1.1 Add `locale.ts`: the `SiteCopy` shape, the English bundle, the
      page/locale URL table, and the language labels.
- [x] 1.2 Add `content.es.ts`: the Spanish bundle — copy, mocks, footer, and the
      structural `ui` strings.
- [x] 2.1 Parameterise every renderer by `SiteCopy`, defaulting to English.
- [x] 2.2 Add `canonicalFor`, `renderHreflang` and `renderLangToggle`.
- [x] 2.3 Localise the structured data, including `inLanguage`.
- [x] 3.1 Add the four Spanish pages under `es/`.
- [x] 3.2 Replace the hardcoded canonicals on the English pages with the
      generated cluster, and add the toggle slot to every page.
- [x] 4.1 Teach `vite.config.mts` the four extra inputs and a route table that
      maps each file to its page and locale; an unmapped path throws.
- [x] 4.2 Style the toggle pill.
- [x] 4.3 Rebuild `sitemap.xml` with all eight URLs and `xhtml:link` alternates.
- [x] 5.1 Tests: locale shape parity, no English fallthrough, hreflang
      reciprocity, self-referencing canonicals, toggle targets, and that no page
      hardcodes a canonical.
- [x] 5.2 `nx run-many -t test lint typecheck build --projects=marketing` and the
      workspace format check pass.
