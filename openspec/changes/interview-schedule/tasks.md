# interview-schedule — Tasks

## 1. Domain (libs/core)

- [x] 1.1 `libs/core`: `time-zone.ts` — `zonedWallTimeToInstant` (gap → forward with a flag,
      overlap → earlier offset), `instantToZonedParts`, `isValidTimeZone`. Tests across a spring and
      autumn DST transition in America/Chicago and Europe/Berlin, and a half-hour zone.
- [x] 1.2 `libs/core`: `interview-round.ts` — schemas, kinds, formats, statuses, caps, activity
      kinds; `ScheduleItemSchema`; contract schemas.
- [x] 1.3 `libs/core`: `toIcs(round, app, appUrl)` — RFC 5545 escaping and 75-octet folding; tests
      assert no prep notes or reflection appear.
- [x] 1.4 `libs/core`: `InterviewRoundStore` port; `DATA_INVENTORY` entry `interview_rounds`.

## 2. API (apps/api)

- [x] 2.1 `apps/api`: `adapters/firestore-interview-round-store.ts` (+ in-memory twin), index
      `owner_id + starts_at`. Version conflicts reuse `ApplicationVersionConflictError` (same `412`
      and `ETag` contract); the cap reuses `ApplicationLimitError('interviews')`.
- [x] 2.2 `apps/api`: `routes/interviews.ts` — list/create under an application, patch/delete by
      id, `.ics` download.
- [x] 2.3 `apps/api`: `GET /schedule` — window bound, rounds of non-archived applications, deadlines
      from summaries, summary-only items.
- [x] 2.4 `apps/api`: cascades — application delete, account
      eraser, export.
- [x] 2.5 `apps/api`: tests — owner scoping, schedule window and
      content, cascades, `trace-shape.spec.ts`.

## 3. Calendar (apps/web)

- [x] 3.1 `apps/web`: sidebar row (Job search group, `owns` `/calendar`), route with `view`/`date`
      address state and the viewport defaults.
- [x] 3.2 `apps/web`: `days()` helper and locale week start; `MonthGrid`, `WeekGrid`, `Agenda` with
      grid roles, labelled cells and keyboard movement.
- [x] 3.3 `apps/web`: item rendering (kind icons, deadline chips, cancelled struck through) and the
      item popover (Join, Open application, Add to calendar, Edit).
- [x] 3.4 `apps/web`: `ScheduleRoundSheet` (a sheet, per the owner's preference) — application select, date/time/zone with DST notice,
      kind, format, location/link, prep notes; prefill from a slot.
- [x] 3.5 `apps/web`: Google Calendar link builder; `.ics` download via fetch + blob.

## 4. Application page (apps/web)

- [x] 4.1 `apps/web`: Interviews tab — upcoming/past, how-did-it-go, reflection, thank-you toggle.
- [x] 4.2 `apps/web`: stage suggestion after scheduling; next-round chip on cards and rows (read
      from one `GET /schedule` of the coming 62 days, not stored on the application).
- [x] 4.3 `apps/web`: i18n en/es (kinds, formats, relative day names); component tests (zone display,
      DST notice, agenda default on narrow, keyboard grid).

## 5. Check

- [x] 5.1 `pnpm nx run-many -t test,typecheck,lint -p core api web`, `pnpm exec tsc -b
apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
