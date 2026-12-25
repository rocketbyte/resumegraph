## Why

Interviews are arranged by email and land in the candidate's own calendar. Today they must type each one into the app again, and a reschedule in one place leaves the other wrong. Connecting Google Calendar removes the double entry: what arrives there is offered here, and what is scheduled here appears there.

## What Changes

- A **Connect Google Calendar** button on the Calendar page, which becomes **Sync now** with the time of the last sync once connected. Settings shows the connection and can disconnect it.
- Events from the owner's main Google calendar arrive as **suggestions**: drawn faded in their place on the calendar, each with **Add** and **Dismiss**.
- The **Calendar** menu item shows how many suggestions are waiting.
- **Add** turns the suggestion into a normal event and opens its side panel, to attach an application and complete the details. Closing the panel keeps the event without an application.
- **Dismiss** deletes the stored event, and it does not come back.
- **Both ways:** an interview scheduled, moved, cancelled or deleted in the app changes in Google, and a change made in Google to an event the app holds changes in the app.
- Changes arrive by Google's notifications, on opening the app, on **Sync now**, and by a scheduled check that covers lost notifications.
- An event can exist without an application.

## Non-goals

- Other calendar providers. The code is written for Google, with no layer for providers that do not exist.
- Calendars other than the owner's main one.
- All-day events, birthdays, focus time, out-of-office and working-location entries: the app's events have a start time.
- Sending the app's reminders and application deadlines to Google.
- Inviting guests, answering invitations or showing who is attending.
- Reading events to guess which application they belong to.

## Capabilities

### New Capabilities

- `google-calendar-sync`: connecting a Google calendar, suggestions, two-way changes, recovery and disconnecting.

### Modified Capabilities

- `interview-schedule`: the schedule carries events without an application and pending suggestions, and adding a round to a calendar by hand no longer states that no account can be connected.
- `marketing-site`: the privacy policy describes the Google Calendar data.

## Impact

- **Code**: `libs/core` (schemas, sync rules, ports), `apps/api` (Google adapter, stores, routes, one scheduled function), `apps/web` (calendar, side panel, sidebar, settings), `apps/marketing` (privacy policy).
- **Data model**: `application_id` on an interview round becomes optional. Existing rounds need no migration.
- **Personal data**: three new stores, `calendar_connections`, `calendar_suggestions` and `calendar_sync_jobs`, declared in `DATA_INVENTORY` and erased with the account. A suggestion keeps a title, times, place and meeting link, never guests or the description, and expires seven days after the event. The access Google grants is stored encrypted. Event content is never sent to a model, a log or a trace. The export includes suggestions and the connection's state, never its credentials.
- **Adapter ownership**: this change owns the adapters for the `GoogleCalendar`, `CalendarConnectionStore` and `CalendarSuggestionStore` ports.
- **Cost**: no LLM call. Google Calendar API use is free within its quota.
- **Depends on**: `account-time-zone` (#176).

### Needed from the owner before release

1. A Google Cloud OAuth client with the Calendar API on, and its redirect addresses.
2. Two secrets, `GOOGLE_CALENDAR_CLIENT_SECRET` and `CALENDAR_TOKEN_KEY`. **A deploy fails while a bound secret is missing.**
3. Google's verification of the app for a sensitive permission. Until it passes, users see an "unverified app" warning and their number is capped. While the consent screen is in "Testing", every connection expires after seven days.

The feature stays hidden while `GOOGLE_CALENDAR_CLIENT_ID` is empty, so the code can ship before verification.
