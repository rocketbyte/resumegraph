# Tasks — marketing-rulebook-blog

Every task is in **apps/marketing**. `libs/core` is read, never modified.

- [x] 1.1 Add `src/blog.ts`: the article table (dimension, slug per language),
      per-language framing copy, and the Spanish rendering of each rule keyed by
      rule id.
- [x] 1.2 Add `renderArticle`, `renderBlogIndex` and `renderArticleLd`, taking
      the rulebook as an argument the way the pricing renderers take the catalog.
- [x] 2.1 Extend `PAGE_PATHS` with the blog and derive article paths from the
      article table, so the canonical, both alternates and the toggle read one
      source.
- [x] 3.1 Generate the sixteen page shells; wire the inputs and the route table,
      including the per-article copy substitution.
- [x] 3.2 Add the navigation and footer entries in both languages.
- [x] 3.3 Add all sixteen URLs to `sitemap.xml` with their alternates.
- [x] 4.1 Style the index list and the rule cards.
- [x] 5.1 Tests: every published statement exists in the rulebook; every rule is
      published; each dimension is covered exactly once; every rule has a Spanish
      rendering; both languages render; articles are versioned by the rulebook.
- [x] 5.2 `nx affected -t lint typecheck test build`, `format:check` and
      `sync:check` pass.
