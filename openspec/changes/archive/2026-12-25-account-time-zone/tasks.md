## 1. Account

- [x] 1.1 `libs/core`: add the optional `time_zone` to `UserProfileSchema` and `UpdateProfileRequestSchema`, validated by `isValidTimeZone`, with `DEFAULT_TIME_ZONE` and `ownerTimeZone(profile)`
- [x] 1.2 `apps/api`: save `time_zone` through `PATCH /me`, and cover saving and refusing an unknown zone in the existing profile spec

## 2. Showing times

- [x] 2.1 `apps/web`: set the active zone from the profile in the shell before the first screen, and replace every `viewerZone()` caller with it
- [x] 2.2 `apps/web`: make `formatDate` use the active zone by default, add `formatDay` for date-only values, and move every `T12:00:00` call to it
- [x] 2.3 `apps/web`: in `Calendar.tsx`, compute each item's day and position, the "now" line, "today" and the window read in the active zone, by wall time
- [x] 2.4 `apps/web`: use the active zone for the remaining browser-zone dates: scheduling's next full hour, reminders, "applied today" and the library's day groups

## 3. Choosing the zone

- [x] 3.1 `apps/web`: add the Time zone row to Settings → Preferences, with search, offset and current time, in English and Spanish, using the existing combobox and row components
- [x] 3.2 `apps/web`: add the one-time offer to the Calendar, where accepting and declining both save a zone

## 4. Verify

- [x] 4.1 `apps/web`: one calendar test with the device and account in different zones, covering an evening event that falls on another day and a date-only deadline; extend the settings test with choosing a zone and a failed save
- [x] 4.2 `apps/web`: in a real browser set to Tokyo with an AST account, check the month, week, day and agenda views, scheduling, Up next and Settings on desktop and phone sizes
- [x] 4.3 Run lint, typecheck, test and build for the affected projects and `pnpm exec tsc -b apps/web/tsconfig.spec.json`, and update the ROADMAP row
