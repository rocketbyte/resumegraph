# calendar-feed

## Why

`interview-schedule` (#126) lets a candidate add one round at a time to their own calendar. A
candidate with a dozen rounds over a month — rescheduled twice by recruiters — wants their phone's
calendar to simply _have_ them, and to follow when a time changes. Every calendar app already
supports that without an integration: a private iCalendar subscription URL. It is the cheapest
possible sync, and it needs no OAuth, no calendar scopes and no stored third-party token.

It is also the first time the product publishes account data at a URL that a non-browser client
fetches without signing in. The design is about making that safe and making the candidate choose
it knowingly.

## What Changes

- **Opt-in subscription.** In Preferences, and from the Calendar's **Subscribe** button, the owner
  can turn on a private calendar feed, choose its detail level, copy the URL, open it in their
  calendar app (`webcal://`), and later **rotate** (new URL, old one stops working) or **turn off**.
- **Two detail levels, the private one by default.** _Private_: each round is "Interview" with its
  time and duration only — nothing about the company, role or link, so a calendar shared with a
  current employer gives nothing away. _Full_: kind, company, role, location and meeting link, as
  the `.ics` download carries. Prep notes, reflections and reminders are in neither.
- **The URL is the credential.** It holds a 256-bit random token; the server stores only its hash.
  The URL is shown once on creation and on each rotation; afterwards the screen shows it masked
  with Rotate. Fetches are rate limited per token. The feed covers 30 days back to 180 days ahead.
- **Visible use.** The setting shows when the feed was last fetched, so a candidate can tell
  whether a URL they forgot about is still being read.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interview-schedule`: a private, revocable calendar subscription.

## Impact

- `libs/core`: `calendar-feed.ts` (`CalendarFeedSchema` — `token_hash`, `owner_id`, `detail`,
  `created_at`, `last_fetched_at`), `toIcsFeed(rounds, apps, detail)` reusing #126's encoder,
  `CalendarFeedStore` port, `DATA_INVENTORY` entry.
- `apps/api`: `adapters/firestore-calendar-feed-store.ts` (**owner** of the `CalendarFeedStore`
  adapter; `calendar_feeds/{token_hash}` plus `owner_id` index), `routes/calendar-feed.ts`:
  `GET /calendar/feed` (state, masked), `POST /calendar/feed` (create or rotate → URL once),
  `PATCH /calendar/feed` (detail), `DELETE /calendar/feed`, and the public
  `GET /calendar/feeds/:token.ics`. `calendar_feed` joins `RateLimitedWork`, keyed by token hash.
  The public route is the one route exempt from App Check, documented beside the guest exemptions
  in `apps/api/README.md`'s protection section; the dev identity resolver is irrelevant to it (it
  resolves no identity, only a token).
- `apps/web`: Preferences section, Calendar header Subscribe dialog.
- **PII.** The feed publishes account data to whoever holds the URL — by design, the candidate's
  calendar app. Defaults minimise it (Private detail; no notes or reflections at any level). Retention: the feed record until turned off; erased on account deletion, after which the
  URL returns 404; in the data export without the token (it is not stored). The token never
  reaches a span, a log line or an error report — the route's span records the feed's hash prefix
  (8 chars) and the item count. `Cache-Control: private, max-age=900`; `X-Robots-Tag: noindex`.
- **Zero LLM spend.**

## Non-goals

- Two-way sync and OAuth calendar connections.
- Per-application or per-kind feeds.
- Reminders in the feed (they are the candidate's to-dos, not appointments; a later change may add
  them as `VTODO` if asked).
- Guest feeds. Guests cannot create one.
