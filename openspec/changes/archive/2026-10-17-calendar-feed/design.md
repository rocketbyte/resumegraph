# calendar-feed — Design

## Token

`POST /calendar/feed` generates 32 bytes from `crypto.randomBytes`, base64url → 43 characters, and
stores `sha256(token)` as the document id `calendar_feeds/{hash}` with `owner_id`, `detail`,
`created_at`. One feed per owner: creating when one exists **rotates** — the old document is
deleted and the new one written in one transaction, so there is no window with two valid URLs. The
response is the only place the token appears:

```
{ url: "https://api.<host>/calendar/feeds/<token>.ics", webcal: "webcal://…", detail, created_at }
```

`GET /calendar/feed` returns `{ enabled, detail, created_at, last_fetched_at, url_hint: "…/feeds/••••Xk2.ics" }`.

## Public read

`GET /calendar/feeds/:token.ics`:

1. Reject anything not matching `^[A-Za-z0-9_-]{43}$` with 404 before hashing.
2. Look up by hash; missing → 404 (identical body and timing class for "never existed" and
   "revoked").
3. `rateLimit` keyed by hash: 60 fetches per hour (calendar clients poll every 15 min–24 h).
4. Read the owner's rounds in [now − 30 d, now + 180 d] for non-archived applications, excluding
   cancelled rounds (a subscribed calendar should drop them; the event disappears on the next
   fetch).
5. Encode with `toIcsFeed` — `X-WR-CALNAME:Interviews`, `REFRESH-INTERVAL;VALUE=DURATION:PT1H`,
   one `VEVENT` per round with a stable `UID` and `SEQUENCE` = the round's version, so reschedules
   update in place in clients that honour it.
6. Update `last_fetched_at` at most once per hour (avoids a write per poll).

Headers: `Content-Type: text/calendar; charset=utf-8`, `Cache-Control: private, max-age=900`,
`X-Robots-Tag: noindex`, no cookies, no CORS.

### Detail levels

| Field       | Private     | Full                       |
| ----------- | ----------- | -------------------------- |
| SUMMARY     | `Interview` | `<Kind> — <Company>`       |
| DTSTART/END | yes         | yes                        |
| LOCATION    | —           | location or meeting link   |
| URL         | —           | meeting link               |
| DESCRIPTION | —           | role at company + app link |

Neither carries prep notes or reflection.

## Settings UI

```
Calendar subscription                                   [ Off ● On ]
 Detail   (•) Private — "Interview" and the time only
          ( ) Full — company, role, location and meeting link
 Your link  https://…/feeds/••••Xk2.ics      [Rotate link]
 Last read by your calendar: 14 minutes ago
 [Add to Apple/Outlook (webcal)]  [How to add to Google Calendar]
 Anyone with this link can see the events it contains. Rotate it if you shared it by mistake.
```

On creation or rotation a dialog shows the full URL once with Copy and the webcal button, and says
it will not be shown again. Google Calendar has no `webcal` handler; the help link explains
"Other calendars → From URL".
