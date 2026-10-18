# application-reminders — Tasks

## 1. Domain (libs/core)

- [x] 1.1 `libs/core`: `reminder.ts` — `ReminderSchema` (date-only or instant+zone due, `due_sort`),
      snooze helpers, caps, contract schemas; `ReminderStore` port; `DATA_INVENTORY` entry.
- [x] 1.2 `libs/core`: `suggestions.ts` — `deriveSuggestions` with the five rules, occasion keys,
      day counting in a given zone; `dismissed_suggestions` on the application (≤ 100).
- [x] 1.3 `libs/core`: `bucketUpNext(items, now, tz)` — overdue/today/week and counts.
- [x] 1.4 `libs/core`: tests — each rule fires and does not fire at its threshold, occasion keys
      re-arm after a stage change, thank-you cleared by the round's toggle, zone-correct day
      boundaries, date-only reminders never given a time.

## 2. API (apps/api)

- [x] 2.1 `apps/api`: `adapters/firestore-reminder-store.ts` (+ in-memory twin), index.
- [x] 2.2 `apps/api`: `routes/reminders.ts` — CRUD, done/reopen, snooze; `GET /suggestions`,
      `POST /suggestions/accept` and `/dismiss` (the key in the body; accept performing each kind's
      action, with the reminder's title worded by the client in the owner's language).
- [x] 2.3 `apps/api`: `GET /up-next?tz=` with `counts` and `active_applications`; reminders in
      `GET /schedule`.
- [x] 2.4 `apps/api`: cascades (application delete), eraser, export; tests incl.
      `trace-shape.spec.ts` (no titles).

## 3. Web (apps/web)

- [x] 3.1 `apps/web`: reminder sheet (date-only by default, optional time), snooze menu.
- [x] 3.2 `apps/web`: `UpNext` on Applications — a header bell with a marker and a once-per-visit hint, opening the buckets with show all, empty
      state, per-item actions; suggestions labelled as suggested.
- [x] 3.3 `apps/web`: `NextSteps` in Overview (At a glance is folded into Overview, #124); due
      marker on cards from the shell's one Up-next read.
- [x] 3.4 `apps/web`: sidebar count in the accessible name only, no visible number (focus + 5-minute visible refresh).
- [x] 3.5 `apps/web`: calendar reminder items and popover actions.
- [x] 3.6 `apps/web`: `AppRoot` landing rule with the loading state; update `AppRoot.spec.tsx` and
      `AppShell.spec.tsx`.
- [x] 3.7 `apps/web`: i18n en/es; component tests.

## 4. Check

- [x] 4.1 `pnpm nx run-many -t test,typecheck,lint -p core api web`, `pnpm exec tsc -b
apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
