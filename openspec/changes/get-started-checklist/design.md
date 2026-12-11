# get-started-checklist — Design

## Steps, in the order the work happens

| Step id       | Label (en)                   | Done when                                                                                   | Opens               |
| ------------- | ---------------------------- | ------------------------------------------------------------------------------------------- | ------------------- |
| `profile`     | Build your career profile    | `CareerProfileStore.get(owner)` is a record                                                 | `/global-resume`    |
| `resume`      | Create your first resume     | `RunStore.listPageByOwner(owner, {limit:1})` has an item                                    | `/resumes/new`      |
| `application` | Track your first application | `ApplicationStore.list` with `archived: false` or `archived: true`, `limit: 1`, has an item | `/applications/new` |
| `assessment`  | Test a skill                 | `AssessmentResultStore.listByOwner(owner)` is non-empty                                     | `/assessments`      |

The order is a constant in `libs/core` (`GET_STARTED_STEPS`), so the API and the web agree on it
and a test can hold one to the other.

**Why these four.** They are the product's loop in order: the profile every resume is drawn
from, the resume, the application it goes to, then practice for the interview. A cover letter is
left out: it belongs to a resume and an application, and a fifth step makes the card longer
than the space it fills.

**Why derived, not recorded.** Each tick is read from the record that proves it, so it cannot
disagree with what the candidate sees on the page. Recording "done" when a step happens would
need a write in four routes owned by four other changes, and a tick that outlives a deleted
record would be the untrue tick this change exists to avoid. The one thing recorded is the
card's closing, because that is a choice, not a fact about records.

**Why not the usage view or the up-next counts.** `usage.used` is this month's allowance on a
paid plan and returns to zero; `active_applications` leaves archived ones out. Both would untick
a step the candidate did.

## Reads and cost

`GET /me/get-started` reads the profile first. If `get_started_closed_at` is set it answers
`{ closed: true }` with no further reads. Otherwise it runs the four checks in parallel (five
reads: the application check is two one-item pages) and answers:

```json
{ "closed": false, "steps": [{ "id": "profile", "done": true }, …] }
```

When every step is done it writes `get_started_closed_at` before answering `closed: true`, so the
next load costs one read. A failed store read is thrown, so `onError` reports it and answers 500
with its `reference`: the card is hidden rather than shown with guessed ticks.

The shell already has the profile. When `get_started_closed_at` is present it never calls the
route; otherwise it calls it once per shell mount and again when the window regains focus after
the candidate has been away, which is when a step is likely to have changed (they finished one
on another screen and came back). No polling.

## Closing

`POST /me/get-started/close` sets `get_started_closed_at` to now if it is absent and returns the
profile. A second call keeps the first time. The × on the card calls it, hides the card at once
(optimistic), and shows it again with a toast if the call fails.

`get_started_closed_at` is server-owned: `PATCH /me`'s strict schema does not accept it, so the
only way to set it is the route above or completing the steps.

The read that completes the checklist answers `{ closed: true, completed: true }`; it is the only
response that carries `completed`, because every later read finds `get_started_closed_at` first.
The card shows "You're all set" with a check for six seconds (a `role="status"` line, so a screen
reader hears it), then hides. Reloading in that window simply shows nothing, which is the closed
state anyway.

## Counting

Two event names join `AnalyticsEvent` in `apps/web/src/analytics.ts`, the cookieless counter
already used for sign-up and the tracker: `get-started-completed`, sent when the card receives
`completed`, and `get-started-closed`, sent when the × closes it with steps open. They carry no
properties: no step, no account, no count. The ratio of the two says whether the checklist is
followed or dismissed.

## The card

In `shell/Sidebar.tsx`, in the rail's flexible space above Referral, hidden on the icon rail
(`group-data-[collapsible=icon]:hidden`) and rendered only when the view says `closed: false`.

- A heading, "Get started", and "N of 4 done" with a progress bar (a `meter`, its value the done
  count, labelled with the same sentence).
- Four rows. An open step is a link with an empty circle; a done step is plain text with a
  filled check in the product's blue, struck through in the muted ink. The first open step is
  marked by a blue circle and a semibold blue label so the eye lands on it ("Next:" for a
  screen reader); labels truncate rather than widen the rail.
- A × button, "Close Get started", top right.
- Styling follows the rail: a soft fill with no border or shadow, 13px labels, the one blue. The
  bar's width eases; a step that turns done while the card is open scales its tick in; the
  finishing check scales in. All motion is `motion-safe` only.

Accessibility: the card is a `section` named by its heading; the steps are a list; done is said
in words ("Done:" before the label, visually hidden), not by the tick alone.

## Errors

Both routes let a store failure throw: `onError` in `app.ts` reports it and answers 500 with
`reference`, as for any unhandled failure. Neither route handles a failure itself, so neither
calls `deps.reportFailure`, and neither is a retryable process (`FailureProcessSchema` and the
`Operation` list are unchanged). The web hides the card on a failed read, and restores it with a
toast on a failed close. No new error class; nothing joins `EXPECTED_OUTCOMES`.
