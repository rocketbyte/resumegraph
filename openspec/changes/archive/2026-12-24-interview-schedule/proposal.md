# interview-schedule

## Why

The interview is the moment the whole search is for, and it is the one the product knows least
about. A candidate with four processes running has a phone screen Tuesday, a take-home due
Thursday and a panel next week, in two time zones, with links in four emails. They need one place
that answers _what is next, when, and how do I join_ — and, afterwards, somewhere to
write down how it went while they still remember.

A word on naming: the product already has an "interview" — the batched questions the tailoring
pipeline asks (`tailoring-ux`). In code, the job interview is an **interview round**
(`InterviewRound`, `interview_rounds`) so the two can never be confused; in the interface, inside
an application, "Interviews" is unambiguous and is what candidates call them.

## What Changes

- **Interview rounds on an application.** A round has a kind (recruiter call, phone screen,
  technical, behavioural, case study, take-home, panel, onsite, final, other), a start time **in a
  time zone**, a duration (or, for a take-home, a due time), a format (video, phone, in person), a
  location or meeting link, and prep notes. **No interviewers**: a round records the meeting, not
  the people in it. After it happens: a
  status (scheduled, completed, cancelled), a reflection, and whether a thank-you was sent.
- **An Interviews tab** on the application page: upcoming rounds first, then past; schedule, edit,
  cancel, complete with reflection.
- **Scheduling suggests the stage, never sets it.** Scheduling the first round on an application
  before Interviewing offers "Move to Interviewing?" in place.
- **`/calendar`**, in the Job search group: **Month**, **Week** and **Agenda** views held in the
  address with the date; rounds shown in the viewer's time zone, with the round's own zone beside
  it when it differs; application deadlines (#122's `deadline`) shown as all-day items; a round
  opens a popover with Join, Open application and Add to calendar; an empty slot or the header
  button schedules a round for a chosen application.
- **Add to calendar, without connecting anything.** Each round downloads as an `.ics` file and
  offers a Google Calendar link built in the browser; nothing is synced and no account is linked.
- **Cards show the next round** — the board card and the list row carry a chip with the next
  scheduled round's day and time.
- Activity kinds `interview_scheduled`, `interview_rescheduled`, `interview_completed`,
  `interview_cancelled`.

## Capabilities

### New Capabilities

- `interview-schedule`: interview rounds, the schedule read across applications, the Calendar
  section, and calendar file export.

### Modified Capabilities

- `application-tracker`: the Interviews tab, the next-round chip, the stage suggestion.

## Impact

- `libs/core`: `interview-round.ts` (schemas, kinds), `time-zone.ts` (`zonedWallTimeToInstant`,
  `instantToZonedParts`, both pure over `Intl`, DST-tested), `toIcs(round, app)`,
  `InterviewRoundStore` port, `ScheduleItem` contract, `DATA_INVENTORY` entry.
- `apps/api`: `adapters/firestore-interview-round-store.ts` (**owner** of the `InterviewRoundStore`
  adapter), `routes/interviews.ts` (`/applications/:id/interviews`, `/interviews/:id`,
  `/interviews/:id/ics`, `GET /schedule`), eraser, export, cascade from application deletes.
- `apps/web`: `routes/Calendar.tsx`, `features/calendar/` (month, week, agenda grids — built in
  house over `Intl`; no calendar library), the Interviews tab, schedule dialog, sidebar row.
- **Personal data.** Rounds hold no one's details — no interviewer names or contacts. They hold the
  candidate's own prep notes and reflections (content; the composer asks them to leave out names)
  and meeting links, which can be bearer links to a call. Retention **until
  deleted**; deleted with their application; erased on account deletion; in the data export. The
  `.ics` file contains the kind, company, time, location and meeting link — never prep notes or
  reflections — and is generated on request, not stored. The Google
  Calendar link is opened by the candidate's own action and carries the same fields; the dialog
  says so. Spans carry round ids, kinds, statuses and counts.
- **Zero LLM spend.**

## Non-goals

- Two-way sync with Google, Outlook or Apple calendars, and reading the candidate's calendar for
  free slots. A subscription feed is #129; OAuth sync is a later change if asked for.
- Scheduling links or availability sharing with recruiters.
- Video-call integration.
- Email or push reminders before a round (in-app reminders are #127).
