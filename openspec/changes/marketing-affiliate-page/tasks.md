# Tasks — marketing-affiliate-page

Every task is in **apps/marketing**. Nothing in this change touches `libs/core`,
`libs/agents`, `apps/api` or `apps/web`.

- [x] 1.1 (apps/marketing) Add `affiliates.html`: the two rates, how the window
      is counted, how to join, how commission is paid, the current billing state,
      and what the programme asks of affiliates.
- [x] 1.2 (apps/marketing) Add `AFFILIATE` (window, both rates, contact) and
      `renderAffiliateExample()` to compute the worked example from the plan
      catalog — the featured plan at its default term.
- [x] 1.3 (apps/marketing) Add the `Affiliates` entry to the primary nav on every
      page, and to the footer columns.
- [x] 2.1 (apps/marketing) Teach `vite.config.mts` the fourth HTML input and the
      `<!--AFFILIATE_EXAMPLE-->` replacement.
- [x] 2.2 (apps/marketing) Add the URL to `public/sitemap.xml`.
- [x] 3.1 (apps/marketing) Style the two rate cards; the lead card is marked the
      way the featured plan is.
- [x] 4.1 (apps/marketing) Tests: both rates and the window are stated; the
      example equals the catalog arithmetic at both rates and names its plan;
      applications are by email and no dashboard is promised; the billing state
      is disclosed.
- [x] 4.2 (apps/marketing) `pnpm nx run-many -t test lint build --projects=marketing`
      and the workspace Prettier check pass.
