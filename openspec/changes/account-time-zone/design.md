## Context

`viewerZone()` in `apps/web/src/features/interviews/rounds.ts` returns the browser's zone. The calendar, scheduling, reminders, Up next and Insights call it. Two other habits assume the browser's zone without naming it:

- **Days as local dates.** `dayKey`, `parseDay`, `addDays` and `monthGrid` carry a day as a `Date` at local midnight. `Calendar.tsx` places events and the "now" line with `getHours()`.
- **Dates as local noon.** Date-only values are formatted as ``formatDate(`${date}T12:00:00`)``.

`libs/core/src/lib/time-zone.ts` already converts wall times to instants and back, daylight saving included, with `Intl` alone. The API already takes a `tz` parameter or a `time_zone` field where it counts days.

## Goals / Non-Goals

**Goals**

- One zone per account, read from one place, on every screen.
- No day drifts when the device and the account are in different zones.

**Non-Goals**

- A date library. `time-zone.ts` answers the questions asked.
- Rewriting the API's existing parameters.

## Decisions

### 1. An optional field, and a default resolved in one function

`UserProfileSchema.time_zone` is optional, and `ownerTimeZone(profile)` in `libs/core` returns it or `DEFAULT_TIME_ZONE`. An absent field is what says "never chosen", which the offer needs. Writing the default into every profile would lose that.

"AST" is read as `America/Santo_Domingo`. The IANA name is required because the abbreviation is ambiguous and is not accepted by `Intl` everywhere. `America/Halifax` was not chosen because it changes to daylight time.

### 2. The web app holds the zone as it holds the language

The shell already owns the profile. It sets the active zone before the first screen is drawn, as it does the locale, and re-renders on change. `viewerZone()` is replaced by that value, so callers keep their shape. Reading the device's zone remains in one function, used only by the offer.

### 3. Instants and dates are formatted by different functions

`formatDate` formats an **instant**, in the account's zone unless a zone is passed. A new `formatDay` formats a **`YYYY-MM-DD` date** with no zone conversion. Every `T12:00:00` call moves to `formatDay`: local noon formatted in another zone can land on the day before.

### 4. Day arithmetic stays; only its edges change

A `Date` at local midnight is still a fine carrier for "a day" in grid arithmetic. What changes is each crossing between instants and days, which goes through `zonedDateTime` and `zonedWallTimeToInstant` in the account's zone: the day an item belongs to, its vertical position, the "now" line, "today", and the `from` and `to` that are read.

### 5. Clients keep sending the zone

Requests that count days already carry the zone, and now carry the account's. Reading it from the profile on the server would add a read to each of them for the same answer.

## Risks / Trade-offs

- [Owners outside AST see different times after the release] → The offer on the Calendar corrects it in one step, and the interview's own zone is still shown beside the time.
- [A missed browser-zone call shows one wrong time] → Search for `getHours`, `getDate`, `getDay`, `setHours`, `resolvedOptions` and `T12:00:00` in `apps/web/src`, and check the app once with the device in Tokyo and the account in AST.
- [A day with a daylight-saving change has 23 or 25 hours] → Positions come from the wall time, not from elapsed milliseconds.
