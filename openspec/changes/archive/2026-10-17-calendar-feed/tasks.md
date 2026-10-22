# calendar-feed — Tasks

## 1. Domain (libs/core)

- [ ] 1.1 `libs/core`: `calendar-feed.ts` — schema, detail levels, `toIcsFeed` (calendar name,
      refresh interval, `SEQUENCE` from version, private/full field table); `CalendarFeedStore`
      port; `DATA_INVENTORY` entry. Tests: private level carries no company, no level carries notes
      or reflections, cancelled rounds omitted.

## 2. API (apps/api)

- [ ] 2.1 `apps/api`: `adapters/firestore-calendar-feed-store.ts` — rotate in one transaction,
      `last_fetched_at` throttled to hourly; in-memory twin.
- [ ] 2.2 `apps/api`: owner routes (`GET/POST/PATCH/DELETE /calendar/feed`), guest refused.
- [ ] 2.3 `apps/api`: public `GET /calendar/feeds/:token.ics` — shape check, hash lookup, rate
      limit by hash (`calendar_feed` in `RateLimitedWork`), window read, headers; App Check
      exemption recorded in the README's protection section.
- [ ] 2.4 `apps/api`: eraser and export (no token); tests — rotation invalidates, revoked and unknown
      identical, rate limit, `trace-shape.spec.ts` asserts the token never appears.

## 3. Web (apps/web)

- [ ] 3.1 `apps/web`: Preferences section — toggle, detail radio, masked link, rotate, last read,
      webcal and Google help.
- [ ] 3.2 `apps/web`: show-once dialog with Copy; Calendar header Subscribe entry.
- [ ] 3.3 `apps/web`: i18n en/es; component tests.

## 4. Check

- [ ] 4.1 `pnpm nx run-many -t test,typecheck,lint -p core api web`, `pnpm exec tsc -b
apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
