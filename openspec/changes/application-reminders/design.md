# application-reminders — Design

## Model

```ts
Reminder = {
  id, owner_id,
  application_id?: string
  title: string                    // 1..200
  due: { date: string /* YYYY-MM-DD */ } | { at: string /* instant */; time_zone: string }
  status: 'open' | 'done'
  done_at?: string
  origin: 'user' | 'suggestion'
  suggestion_key?: string
  version, created_at, updated_at
}
```

Firestore `reminders/{id}`, index `owner_id + status + due_sort` (`due_sort` = the instant, or the
date at 00:00 in the owner's zone — stored so the range query is one field). Caps: 500 open
reminders per account.

A due **date** without a time is the common case ("follow up this week") and is never shown with a
fabricated time; it is all-day on the calendar and "Today" in Up next for the whole day.

## Suggestions

`deriveSuggestions` in `libs/core` is pure and is the only definition of each rule:

| Kind             | Fires when                                                                                           | Key                                     | Accept does                                                                      |
| ---------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------- |
| `follow_up`      | stage ∈ {applied, screening}, last stage entry ≥ 7 days ago, no open reminder with this key's prefix | `follow_up:<app>:<last stage entry at>` | creates a reminder due today                                                     |
| `thank_you`      | a round completed or ended ≤ 3 days ago, `thank_you_sent_at` unset                                   | `thank_you:<round>`                     | creates a reminder due today; the round's "Thank-you sent" toggle also clears it |
| `deadline`       | stage = saved, deadline within 3 days                                                                | `deadline:<app>:<deadline>`             | opens the application (Mark as applied)                                          |
| `record_outcome` | round still `scheduled`, ended > 24 h ago                                                            | `record_outcome:<round>`                | opens the round's "How did it go?"                                               |
| `close_out`      | stage = applied, last stage entry ≥ 30 days ago                                                      | `close_out:<app>:<last stage entry at>` | moves to `no_response`                                                           |

Keys include the occasion (the stage entry time, the deadline), so dismissing "follow up" on the
first quiet week does not dismiss it after the next stage change. Dismissed keys are kept on the
application (`dismissed_suggestions`, newest 100), not in a collection: they die with it.

Ages are computed in **days in the owner's time zone** (from the browser, sent as `tz` on the read),
so "7 days" means seven calendar days where the candidate lives.

## Reads

- `GET /up-next?tz=` → `{ overdue: Item[], today: Item[], week: Item[], counts: { overdue, today } }`
  where `Item` is a round (summary as in #126), a reminder, or a suggestion. One request: it reads
  active application summaries, open reminders and rounds in [now − 3 days, end of week], derives
  suggestions, and buckets everything. At the caps this is three bounded reads.
- The sidebar count reads `counts` from the same endpoint, refreshed on focus and every 5 minutes
  while the tab is visible — not on every navigation.
- `GET /schedule` gains `{ type: 'reminder', id, application_id?, title, due, status }`.

## Up next

```
Up next                                                           [+ Reminder]
 OVERDUE (1)
  ⚑ Follow up with Globex — applied 9 days ago        [Accept] [Dismiss]
 TODAY (2)
  ☎ 10:00 Phone screen — Acme                         [Join]
  ✓ Send portfolio link to Acme                        [Done] [Snooze ▾]
 THIS WEEK (1)
  ⚑ Apply to Initech before Fri 24 Oct                 [Open]
```

The buckets open from a bell in the Applications header, marked while anything is coming up, with a
hint under it once per visit. At most five rows per bucket with "Show all". Empty: "Nothing due.
Nice." with the add action. A suggestion row reads as a suggestion (flag icon, "Suggested"
label), never as something the candidate wrote.

## Landing

`AppRoot`'s start address: `/applications` when the account has ≥ 1 non-archived application in a
non-closed stage, else `/resumes`. The answer comes from `counts` plus an `active_applications`
field on the same `/up-next` response, fetched once at start; while it is loading the shell shows
the existing loading state rather than flashing Documents. An explicit address always wins; this
only decides the root. Unknown paths still redirect to Documents.
