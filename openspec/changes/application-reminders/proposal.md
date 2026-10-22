# application-reminders

## Why

A tracker that only records is a spreadsheet with better typography. What a candidate loses in a
long search is not the record, it is the _next action_: the follow-up that should have gone out a
week after applying, the thank-you note after the panel, the application with a deadline on
Friday. Those actions are predictable from data the tracker already has — a stage that has not
moved, a round that has ended, a deadline — so the product can propose them without a model and
without guessing.

With them, Applications has something worth landing on, and the landing rule `app-shell` set when
there was nothing to track ("Documents is the landing section") can change for the candidates who
are actually running a search.

## What Changes

- **Reminders.** The owner can add a reminder — a title, a due date or date-and-time, optionally an
  application — and complete, snooze (tomorrow, in 3 days, next week) or delete it.
- **Suggestions, by rule, not by model.** Derived on read, never stored until acted on:
  - **Follow up** — an application in Applied or Screening whose stage has not changed for 7 days
    and has no open follow-up reminder.
  - **Send a thank-you** — a round completed or ended in the last 3 days with no thank-you recorded.
  - **Apply before the deadline** — an application in Saved whose deadline is within 3 days.
  - **Record the outcome** — a scheduled round that ended more than a day ago.
  - **Close it out?** — an application in Applied with no change for 30 days, offering _No
    response_.
    Each suggestion can be **accepted** (it becomes a reminder, or performs its one action) or
    **dismissed** (never shown again for that application and occasion).
- **"Up next"** at the top of Applications: Overdue, Today, This week — rounds, reminders and
  suggestions together, each with its one action (Join, Done, Snooze, Accept, Dismiss).
- **A count on the sidebar.** The Applications row shows the number of overdue and today's items;
  zero shows nothing.
- **The application page's Next steps**: in the At a glance rail (and the Overview tab), the
  application's open reminders and suggestions with Add reminder.
- **Reminders on the Calendar**, as timed items or all-day chips with a check icon.
- **Landing.** A signed-in user with at least one active application lands on Applications; one
  without lands on Documents, as today.

## Capabilities

### New Capabilities

- `application-reminders`: reminders, rule-based suggestions, and the Up next summary.

### Modified Capabilities

- `interview-schedule`: the schedule includes reminders; the Calendar shows them.
- `application-tracker`: Up next on Applications; Next steps on the application page; the sidebar
  count.
- `app-shell`: the landing section depends on whether the user has an active job search.

## Impact

- `libs/core`: `reminder.ts` (schemas), `suggestions.ts` (`deriveSuggestions(apps, rounds,
reminders, dismissed, now)` — pure, one rule per kind, each with a stable key such as
  `follow_up:<application_id>:<stage_entry_at>` so dismissing one occasion does not dismiss the next),
  `ReminderStore` port, `DATA_INVENTORY` entry.
- `apps/api`: `adapters/firestore-reminder-store.ts` (**owner** of the `ReminderStore` adapter),
  `routes/reminders.ts` (`/reminders`, `/suggestions`, accept/dismiss), `GET /up-next`, schedule
  items of type `reminder`; dismissed keys on the application (`dismissed_suggestions`, ≤ 100);
  cascades and erasers.
- `apps/web`: `UpNext`, `NextSteps`, reminder dialog, sidebar count, calendar items, landing rule in
  `AppRoot`.
- **PII.** Reminder titles are free text in the candidate's words: content, **until deleted**,
  deleted with their application, erased with the account, exported. Suggestions are not stored;
  only their dismissal keys are, and those are ids and timestamps. Spans carry kinds and counts.
- **Zero LLM spend.** Suggestions are rules over stored fields.

## Non-goals

- Email, SMS or push notifications. The product has no notification channel today; adding one is
  its own change with its own consent and unsubscribe design.
- Drafting the follow-up or thank-you message, or any interview preparation. The tracker makes no
  model call.
- Recurring reminders.
- User-configurable rule thresholds. Seven days, three days and thirty days are conventional; a
  setting nobody changes is a setting nobody needed.
