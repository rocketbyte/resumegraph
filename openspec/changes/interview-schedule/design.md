# interview-schedule — Design

## Model

```ts
InterviewKind   = 'recruiter_call' | 'phone_screen' | 'technical' | 'behavioral' | 'case_study'
                | 'take_home' | 'panel' | 'onsite' | 'final' | 'other'
InterviewFormat = 'video' | 'phone' | 'in_person'
InterviewStatus = 'scheduled' | 'completed' | 'cancelled'

InterviewRound = {
  id, owner_id, application_id,
  kind: InterviewKind
  title?: string                 // ≤120, e.g. "System design with the platform team"
  starts_at: string              // ISO instant (UTC) — for a take-home, the due time
  time_zone: string              // IANA, validated with Intl.supportedValuesOf('timeZone')
  duration_minutes?: number      // 5..720; absent for a take-home
  format?: InterviewFormat
  location?: string              // ≤300
  meeting_url?: string           // https, ≤2048
  prep_notes?: string            // ≤10_000
  status: InterviewStatus
  reflection?: string            // ≤10_000
  thank_you_sent_at?: string
  version, created_at, updated_at
}
```

**Instant plus zone, never a wall-clock string alone.** The instant sorts and ranges; the zone is
what the recruiter wrote ("10:00 Chicago time") and is shown beside the local time when they
differ, so a candidate travelling or interviewing abroad sees both. The form takes a date, a time
and a zone (default: the browser's) and converts with `zonedWallTimeToInstant`; a time that falls in
a DST gap is moved forward and the form says so; an ambiguous one (DST overlap) takes the earlier
offset.

Firestore `interview_rounds/{id}`, index `owner_id + starts_at`. Caps: 50 rounds per application.

## Schedule read

`GET /schedule?from=<instant>&to=<instant>` (window ≤ 62 days — a month view plus its leading and
trailing days):

```ts
ScheduleItem =
  | { type: 'interview'; id; application_id; company; title; kind; status;
      starts_at; ends_at?; time_zone; format?; meeting_url? }
  | { type: 'deadline'; application_id; company; title; date }   // from Application.deadline
```

Summary-only: no prep notes or reflection. Rounds of archived applications are
excluded; cancelled rounds are included and drawn struck through, because a cancelled Tuesday call
is still something the candidate wants to see they no longer have. #127 adds `type: 'reminder'`.

Deadlines are read from the owner's application summaries (no extra index): the API reads active
summaries (already capped) and filters by date.

## Calendar export

`GET /interviews/:id/ics` returns `text/calendar` as an attachment, built by `toIcs` in core:

```
BEGIN:VCALENDAR / PRODID:-//ResumeGraph//Interviews//EN / VERSION:2.0 / METHOD:PUBLISH
BEGIN:VEVENT
UID:<round id>@resumegraph
DTSTAMP / DTSTART (UTC) / DTEND or DURATION
SUMMARY:<Kind> — <Company>
LOCATION:<location or meeting link>
URL:<meeting link>
DESCRIPTION:<role> at <company>\n<link to the application page>
END:VEVENT
END:VCALENDAR
```

Lines folded at 75 octets; text escaped per RFC 5545. The Google link is
`https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=…/…&details=…&location=…`,
built client-side with the same fields.

## Calendar section

```
Calendar                         [‹] October 2026 [›] [Today]   [Month|Week|Agenda]  [+ Schedule]
┌ Mon ─┬ Tue ─┬ Wed ─┬ Thu ─┬ Fri ─┬ Sat ─┬ Sun ─┐
│      │ 10:00│      │ ⏰ Due│      │      │      │
│      │ ☎ Acme│     │ Globex│      │      │      │
│      │ Phone │     │ take- │      │      │      │
```

- **Address**: `/calendar?view=month|week|agenda&date=YYYY-MM-DD`. Default view: Week ≥ 1100px,
  Month ≥ 720px, Agenda below. Week starts per locale (`Intl.Locale#weekInfo`, Monday fallback).
- **Items**: an icon per kind (phone, code, people, briefcase, clipboard), company and time; kind is
  never conveyed by colour alone. Deadlines are all-day chips with a flag icon.
- **Popover** on an item: kind, role and company, local time (and the round's zone if different),
  format and location, **Join** (meeting link, new tab, `noopener noreferrer`), **Open
  application** (Interviews tab), **Add to calendar** (`.ics` / Google), **Edit**.
- **Scheduling** from an empty slot prefills date and time; from the header, the next full hour.
  The dialog's first field is the application (combobox over active applications).
- **Agenda**: the next 30 days grouped by day, "Today" and "Tomorrow" named, then dated; the default
  on phones and the one view where everything is a full-width row with Join on it.
- **Keyboard**: arrow keys move the focused day in Month/Week, Enter opens it, `t` jumps to today;
  each grid is a `grid` role with labelled cells.
- No calendar library: the views are three components over a `days(from, to)` helper and the time
  zone helpers; a library would bring its own date model and a large bundle for a fixed, small set
  of views.

## Interviews tab

```
Interviews                                                    [+ Schedule a round]
 UPCOMING
  Tue 21 Oct · 10:00 (17:00 your time)  Technical · Video      [Join] [⋯]
    Prep notes ▾
 PAST
  Mon 13 Oct · 15:00   Recruiter call · Phone   ✓ Completed   Thank-you sent
    How it went ▾
```

A round whose time has passed and is still `scheduled` shows **How did it go?** — mark completed
with a reflection, or cancelled. "Thank-you sent" is a toggle on completed rounds (#127 turns its
absence into a suggestion). The round form has no field for who is interviewing.

## Cascades

- Deleting an application deletes its rounds.
- Account deletion erases `interview_rounds`; the export includes them under their application.
