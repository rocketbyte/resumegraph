# job-search-insights — Tasks

## 1. Domain (libs/core)

- [x] 1.1 `libs/core`: `insights.ts` — period filter, reached/responded/waiting, median days,
      weekly series in a zone with the locale week start, by source, tailored split, salary groups,
      `MIN_SAMPLE` with `Rate` omitting `rate` below it; `InsightsSchema`.
- [x] 1.2 `libs/core`: `weekly_application_goal` (1..100) on the user profile schema.
- [x] 1.3 `libs/core`: tests — archived counted, saved excluded, withdrawal neither, rejection after
      applying counts as response, rate omitted below five, tailored gated on both groups, no
      cross-currency grouping, week boundaries in a non-UTC zone.

## 2. API (apps/api)

- [x] 2.1 `apps/api`: `GET /insights?period=&tz=` over active + archived summaries and the run
      origins of linked resumes; `PATCH /me` accepts the goal; route tests.

## 3. Web (apps/web)

- [x] 3.1 `apps/web`: Insights view in the Applications view switch; period in the address.
- [x] 3.2 `apps/web`: headline line, funnel bars, closed breakdown, weekly bars with goal line and
      Set a goal, with table toggles (`dataviz` skill followed; palette validated light and dark).
      Marks are positioned HTML rather than SVG, so the 4px data ends stay round at every width.
- [x] 3.3 `apps/web`: tailored card (gated, self-selection note), by-source table, salary strip
      plot per currency/period.
- [x] 3.4 `apps/web`: i18n en/es (percentages and counts via `Intl`); analytics events
      `insights-<period>` without figures; component tests (no % below five, table parity).

## 4. Check

- [x] 4.1 `pnpm nx run-many -t test,typecheck,lint -p core api web`, `pnpm exec tsc -b
apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
