## Why

The app shows every time in the time zone of the browser, and the account has no zone of its own. The same interview can therefore read differently on two devices, and a traveller's calendar moves under them. The Google Calendar sync that follows (`google-calendar-sync`) needs one answer to "what time is this for the owner?".

## What Changes

- The account gains a time zone, chosen in **Settings → Preferences → Time zone** from a searchable list.
- Until the owner chooses, the zone is **Atlantic Standard Time (AST)**, stored nowhere and read as `America/Santo_Domingo`: UTC−4 all year.
- When the device's zone differs from the account's and the owner has never chosen, the app offers once to use the device's.
- The calendar, scheduling, reminders, Up next and Insights use the account's zone instead of the browser's.
- Dates without a time, such as an application deadline, stay on their day in every zone.

**Behaviour change:** an owner outside AST who has not chosen a zone sees times in AST, where today they see their browser's. The offer above is how they correct it in one step.

## Non-goals

- Changing the zone automatically when the owner travels.
- Changing the zone a round was arranged in. It is still stored with the round and shown beside the owner's time.
- Time zones on the marketing site or in the browser extension.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-profile`: the profile holds the owner's time zone, with a default.
- `user-preferences`: a control to choose it, and the offer to use the device's.
- `interview-schedule`: times are entered and shown in the account's zone.

## Impact

- **Code**: `libs/core` (`user.ts`, `time-zone.ts`), `apps/api` (`PATCH /me`), `apps/web` (settings, calendar, scheduling, reminders, insights, `i18n/format.ts`).
- **API**: `PATCH /me` accepts `time_zone`. No other request changes; existing `tz` parameters now carry the account's zone.
- **Personal data**: one field on `profiles`, already in the data inventory, the export and account deletion. No new store.
- **Cost**: no LLM call.
- **Depends on**: nothing. `google-calendar-sync` (#177) depends on this change.
