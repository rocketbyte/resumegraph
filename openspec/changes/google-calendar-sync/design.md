## Context

- **Events today.** An `InterviewRound` (`libs/core/src/lib/interview-round.ts`) is an instant, a zone, a kind and a place, always on an application. `GET /schedule` joins rounds, deadlines and reminders for the calendar. `ScheduleRoundSheet` creates and edits a round.
- **Google today.** Sign in with Google goes through Firebase and yields no lasting access to a calendar. "Add to Google" opens a prefilled page and connects nothing.
- **Platform.** One Hono app on Cloud Functions, Firestore reached only by the API, secrets by `defineSecret`, background work by `onSchedule` sweeps. PayPal is called with plain `fetch` from an adapter, and its webhook is exempt from App Check.

Google's rules this design follows, read on 2026-12-25:

- An incremental sync uses `syncToken`. A `410` means start again. `timeMin` and `timeMax` are allowed on the first request and refused with a token ([sync guide](https://developers.google.com/workspace/calendar/api/guides/sync), [events.list](https://developers.google.com/workspace/calendar/api/v3/reference/events/list)).
- Notifications say only that something changed, are "not 100% reliable", expire, and are not renewed automatically ([push guide](https://developers.google.com/workspace/calendar/api/guides/push)).
- `events.insert` accepts a caller's id of 5 to 1024 characters from `a`–`v` and `0`–`9`.
- `sendUpdates` defaults to `externalOnly` on a patch, which emails guests.
- A refresh token expires after six months unused, and after seven days while the consent screen is in "Testing" ([OAuth 2.0](https://developers.google.com/identity/protocols/oauth2)).

## Goals / Non-Goals

**Goals**

- The two calendars agree soon after any change, and always in the end, whatever notification or request is lost.
- Nothing of the owner's is lost, duplicated or sent to other people.
- The sync rules are pure functions in `libs/core`. Google and Firestore stay in adapters.

**Non-Goals**

- A layer for several providers. `GoogleCalendar` is a port because the core may not import `fetch` calls to Google and the rules need testing without them, not to host Outlook later.
- Google's SDK. Six endpoints through `fetch`, as with PayPal, avoid a large dependency.

## Decisions

### 1. An added event is a round without an application

`application_id` becomes optional on `InterviewRound`. An added event has the kind `other`, Google's title, and is attached later through `PATCH /interviews/:id { application_id }`, allowed only while it has none.

_Alternative:_ a separate "event" type, converted when an application is attached. It would double the panel, the schedule item, the export and both directions of the sync. The cost of the choice is that every reader of `application_id` must handle its absence, and the type checker finds them. Scheduling inside the app still asks for an application.

### 2. Three stores, reached only by the API

| Store                  | Key                        | Holds                                                                                                                     | Kept                                           |
| ---------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `calendar_connections` | `uid`                      | encrypted refresh token, calendar name, state, sync token, notification channel, `next_sync_at`, lease, dismissal markers | until disconnected                             |
| `calendar_suggestions` | hash of `uid` and event id | title, start, end, zone, place, meeting link, event and series ids, etag                                                  | until decided, or TTL seven days after it ends |
| `calendar_sync_jobs`   | hash of `uid` and event id | operation, round id, attempts, next attempt                                                                               | until sent                                     |

Dismissal markers are keyed hashes of the event or series id. They are pruned when they have not matched for a year, so the document stays small. All three join `DATA_INVENTORY`, the erasers and, except credentials and jobs, the export.

A round in Google also carries a server-owned `google` field: event id, origin (`app` or `google`), whether the owner organizes it, etag, link, and the values both sides last agreed on.

### 3. Access: the code flow, finished by the signed-in app

`POST /calendar/google/authorize` returns Google's address with `access_type=offline`, `prompt=consent`, PKCE and a random `state`. The `state` hash, `uid`, verifier and a ten-minute expiry are stored for one use. Google returns to a page **of the web app**, which removes the code from the address before telemetry starts and posts it to `POST /calendar/google/connect` with the owner's normal sign-in. The API checks that the state belongs to that `uid`.

_Why not a callback on the API:_ it would carry no sign-in, so a person could be led to attach their calendar to someone else's account.

The only scope is `calendar.events.owned`, which covers list, insert, patch, delete and watch on the main calendar. Google lets users untick a scope, so the granted scopes are checked. The OAuth client is separate from the one Firebase uses for sign-in.

### 4. Credentials

The refresh token is encrypted with AES-256-GCM from `node:crypto`, with a random nonce, the `uid` as additional data and a key version for rotation. The key is a secret, not a value in the database. Access tokens live in memory only.

### 5. Reading from Google

`pull(uid)` runs under a lease on the connection. A trigger that finds the lease held marks the connection dirty, and the holder runs once more.

- **First read:** `singleEvents=true` from now to 180 days ahead, all pages, then store `nextSyncToken`. The token is stored only after the last page is applied, so a crash repeats work and loses nothing.
- **Next reads:** the same query with the token.
- **`410`, and weekly:** a full read, compared with what is stored. The weekly read also moves the 180-day window. An added event missing from a full read is fetched by id before it is called deleted.

Each event goes through one pure function, `reconcile(event, round | suggestion | marker, now)`, which returns the action: suggest, update the suggestion, remove it, update the round, cancel the round, or nothing.

### 6. Writing to Google

The job is written **in the same transaction as the round**. The request then tries to send it once, with a short time limit, and answers the owner either way. The sweep retries what is left, with growing delays.

- One job per event, holding ids only. The worker reads the round as it is now, so several quick edits become one correct write.
- The event id is derived from the round id, so a repeated create meets `409` and becomes an update.
- Every write uses `sendUpdates=none`, and a private extended property marks the event as the app's.
- Updates carry `If-Match`. On `412` the event is read again and merged.

### 7. Merging

The `google` field keeps the values last agreed on. Comparing them with both sides says who changed what: one side changed, take it; both changed, take the later by `updated`. The same comparison makes the echo of the app's own write a no-op, with no timers or flags.

The app owns the application, kind, notes, reflection and status. Time, length, title and place are shared, unless someone else organizes the event, when they are Google's. The title sent for an app round is generated from its kind and company until the owner gives it one, in either place.

### 8. Staying in step

One function, `calendarSyncSweep`, runs every 15 minutes. It sends due jobs, and pulls the connections whose `next_sync_at` has passed. That one indexed field serves the six-hour check, retries and channel renewal, so idle accounts cost nothing. Channels are requested for seven days and replaced a day before they expire. The old one is stopped after the new one works.

`POST /webhooks/google-calendar` finds the connection by channel id, compares a hash of the channel token in constant time, and pulls. It joins the App Check exemptions beside the payment webhook.

| Google's answer                               | What happens                                        |
| --------------------------------------------- | --------------------------------------------------- |
| `400 invalid_grant`, or `401` after a refresh | connection becomes `needs_reconnect`; no more calls |
| `403` or `429` for rate, `5xx`, timeout       | retry with exponential delay and jitter             |
| `404` or `410` on a delete                    | treated as done                                     |
| `410` on a list                               | full read                                           |
| `412`                                         | read, merge, retry                                  |

A process that keeps failing is reported through `deps.reportFailure` as `calendar.pull` or `calendar.push`, with `retry: 'server'`, and resolved on success.

### 9. Time zones

Google's `dateTime` with its offset is an instant, and is stored as one with the event's `timeZone`. If the event has none, or one that `isValidTimeZone` refuses, the calendar's zone is used. Everything is drawn in the account's zone from `account-time-zone`, and an event's own zone is shown beside it when it differs. Events are written to Google with the instant and the round's zone.

### 10. The screens

- The page's button is **Connect Google Calendar**, then **Sync now** with the last sync, then **Reconnect** if needed.
- `ScheduleItem` gains the type `suggestion`. It is drawn with a dashed outline, the word "Suggested", and a faded background, not faded text, so contrast holds.
- The number in the menu comes with the connection's state in one small read, held by a provider beside `UpNextProvider`.
- **Add** saves, then opens the existing `ScheduleRoundSheet` on the new round, with its application optional and Google's fields read-only when someone else organizes the event.

## Risks / Trade-offs

- [Google's verification takes weeks and may ask for changes] → The narrowest scope, a finished privacy policy, and a feature that stays hidden until its client id is set.
- [A busy calendar brings many suggestions] → Dismissing a series removes it whole, declined events are skipped, and at most 1,000 suggestions are kept, the soonest first.
- [Moving "this and following" in a repeating event replaces it in Google] → The added occurrence is shown cancelled and the new one is suggested.
- [Revoking access may end Google's other grants to the same project] → Sign-in is through Firebase and asks again if needed. Checked in 6.2.
- [A deploy fails without the new secrets] → They are created before the merge, listed first in the tasks.
- [An old client meets a round without an application] → The API and web are released together, and the extension does not read rounds.

## Settled while building

- **The code leaves the address in the first inline script of `index.html`**, not in the page's module: the analytics script is parsed before the app's. Its hash is in the CSP. The browser's own page timing keeps the original address, and Sentry names page-load spans after it, so `instrument.ts` also removes the query of that address from every event.
- **"The same calendar" on reconnecting is judged by the events the app holds**: up to three are looked up by id with the new access. The one scope names no calendar, and two accounts can give theirs the same name. The name decides only when the app holds no event. An account that has been disconnected keeps no connection to compare with; its rounds are recognised one by one.
- **Every dismissal is remembered for a year after its event was last seen**, not only until the event's date, so one moved to a later day stays away too.
- **Deleting an added Google event queues its marker** (`dismiss`) in the transaction that deletes the round, so a failure cannot bring it back.
- **A deletion undone in Google** puts the round back on the schedule, unless the owner had cancelled it in the app. The link records when the deletion was seen and whether it cancelled the round.
- **The app's own late write is not a change made in Google.** An edit remembers the values the app had there before it, until Google takes the edit.
- **A round found again after a disconnect is sent once more**, because nothing is queued while no calendar is connected.
- **An app event made all-day in Google** keeps its last time in the app, and other edits do not give it a time again.
- **The description is written only when it changes** (`described` on the link), so what the owner adds to it in Google stays.
- **An edit sends only the fields the owner changed**, and is made again on the current version after a `412`. A sync can touch a round while its form is open.
- **A deletion notice for an added event is confirmed** by reading the event by id before the round is cancelled.
- **Rounds with no application are left out of the reminders' Up next**, whose rows link to an application. They are in the Calendar's own Up next.

## Migration Plan

1. The owner creates the OAuth client and both secrets, and enables the TTL policy and indexes.
2. Release with an empty client id: nothing is visible, and existing rounds behave as before.
3. Set the client id, connect a test account, then submit for verification.
4. To roll back, empty the client id. The sweep stops calling Google, and rounds stay in the app.
