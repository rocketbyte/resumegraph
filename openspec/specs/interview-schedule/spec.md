# interview-schedule Specification

## Purpose

TBD - created by archiving change calendar-feed. Update Purpose after archive.

## Requirements

### Requirement: The owner can subscribe a calendar app to their interviews

The owner SHALL be able to turn on one private calendar subscription, choose its detail level,
rotate its address and turn it off. The address SHALL contain a random token of at least 256 bits;
the server SHALL store only a hash of the token and SHALL show the full address only when it is
created or rotated. Rotating SHALL make the previous address stop working at the same moment the new
one starts. A guest SHALL NOT be able to turn a subscription on.

#### Scenario: Turning the subscription on

- **WHEN** the owner turns the subscription on
- **THEN** the full address is shown once, with an option to open it in a calendar app

#### Scenario: Rotating

- **WHEN** the owner rotates the address
- **THEN** the old address returns not found and the new one serves the feed

#### Scenario: The address is not shown again

- **WHEN** the owner returns to the setting after creating the subscription
- **THEN** the address is shown masked, with the option to rotate it

### Requirement: The feed publishes only what its detail level allows

The subscription address SHALL serve an iCalendar feed of the owner's scheduled and completed
rounds from thirty days ago to one hundred and eighty days ahead, on non-archived applications,
without signing in. At the **private** level — the default — each event SHALL carry only the word
"Interview", its time and its duration. At the **full** level each event SHALL also carry the kind,
company, role, location, meeting link and a link to the application. At no level SHALL the feed
carry prep notes, reflections or reminders. A rescheduled round SHALL keep its event
identity so calendar apps update it in place, and a cancelled round SHALL be left out.

#### Scenario: Private by default

- **WHEN** a calendar app fetches a feed at the default detail level
- **THEN** every event is titled "Interview" and names no company

#### Scenario: A reschedule updates the event

- **WHEN** a round is moved to another day and the feed is fetched again
- **THEN** the event has the same identity and the new time

### Requirement: The feed is safe to leave running

Feed fetches SHALL be rate limited per subscription. A malformed, unknown or revoked address SHALL
receive the same not-found response. The feed SHALL be marked not to be indexed and SHALL NOT be
cached publicly. The token SHALL NOT appear in a span, log or error report. The setting SHALL show
when the feed was last fetched. Account deletion SHALL erase the subscription, after which the
address SHALL return not found.

#### Scenario: A revoked address

- **WHEN** an address is fetched after the subscription was turned off
- **THEN** the response is the same not-found response as for an address that never existed

#### Scenario: Seeing the feed is in use

- **WHEN** the owner's calendar app fetched the feed ten minutes ago
- **THEN** the setting shows that it was last read about ten minutes ago

### Requirement: An application records its interview rounds

The owner SHALL be able to schedule, edit, cancel, complete and delete **interview rounds** on an
application. A round SHALL have a kind, a start instant and the time zone it was arranged in, and
MAY have a duration, a format, a location, an `https` meeting link and prep notes. A round SHALL
have no field for the people interviewing. A take-home round's start SHALL be its due time and it SHALL NOT
require a duration. A completed round MAY carry a reflection and the time a thank-you was sent.
Edits SHALL carry the version they were made against. An application SHALL hold at most fifty
rounds. Each schedule, reschedule, completion and cancellation SHALL write an activity entry on the
application.

#### Scenario: Scheduling a video interview

- **WHEN** the owner schedules a technical round at 10:00 in America/Chicago for 60 minutes with a
  meeting link
- **THEN** the round is stored with that instant, zone, duration and link, and the
  application's log records it

#### Scenario: Completing a round

- **WHEN** the owner marks a past round completed with a reflection
- **THEN** the round's status is completed and its reflection is kept

### Requirement: Times are entered in a zone and shown in the viewer's

A round's time SHALL be entered as a date, a time and an IANA time zone, defaulting to the
owner's account zone, and SHALL be stored as an instant with that zone. A round SHALL be displayed in
the owner's account zone and, when its own zone differs, also in its own. A time that does not exist in
the zone because of a daylight-saving change SHALL be moved to the next valid time and the owner
SHALL be told; an ambiguous time SHALL take the earlier offset.

#### Scenario: An interview in another zone

- **WHEN** an owner whose account zone is Europe/Berlin opens a round arranged for 10:00 America/Chicago
- **THEN** it shows 17:00 Berlin time and 10:00 Chicago time

#### Scenario: A time in the daylight-saving gap

- **WHEN** a round is entered at 02:30 on the night clocks skip from 02:00 to 03:00
- **THEN** it is saved at 03:00 and the form says the time was adjusted

### Requirement: The schedule is read across applications as summaries

The API SHALL return, for a window of at most 62 days, the owner's interview rounds and application
deadlines that fall in it, across all non-archived applications, each with its application's id,
role and company. It SHALL also return the rounds in the window that have no application, under their
own title, and the pending calendar suggestions in the window, marked as suggestions. Cancelled rounds
SHALL be included and marked. A schedule item SHALL NOT carry prep notes or a reflection.

#### Scenario: Reading a month

- **WHEN** the owner reads the schedule for October
- **THEN** it holds every round and deadline in October across their active applications, and no
  prep notes

#### Scenario: A window too wide

- **WHEN** the schedule is requested for a window of 90 days
- **THEN** the request is refused as invalid

#### Scenario: An event with no application

- **WHEN** the owner added a Google event and attached no application
- **THEN** the schedule holds it under its own title, and it offers no link to an application

### Requirement: The Calendar shows the schedule by month, week or agenda

The sidebar's Job search group SHALL include **Calendar**. The Calendar section SHALL show the
schedule as a month grid, a week grid or an agenda of the coming thirty days, with the view and the
date held in the address. Each item SHALL be identified by an icon and text as well as colour.
Opening an item SHALL show its details with actions to join (when it has a meeting link), open its
application, add it to a calendar and edit it. Choosing an empty day or time, or the schedule
action, SHALL open scheduling with the date and time prefilled and an application to choose. The
month and week grids SHALL be navigable by keyboard.

#### Scenario: Agenda on a phone

- **WHEN** the Calendar is opened on a narrow viewport with no view in the address
- **THEN** the agenda view is shown

#### Scenario: Joining from the calendar

- **WHEN** the owner opens a round with a meeting link from the calendar and chooses Join
- **THEN** the meeting link opens in a new tab without passing the opener

#### Scenario: Scheduling from an empty slot

- **WHEN** the owner chooses an empty Thursday 14:00 slot in the week view
- **THEN** the scheduling dialog opens for Thursday at 14:00 and asks which application

### Requirement: A round can be added to the candidate's own calendar without connecting it

The owner SHALL be able to download a round as an iCalendar file and to open a pre-filled Google
Calendar event. Both SHALL carry the round's kind, company, role, time, location and meeting link
and a link to the application page, and SHALL NOT carry prep notes or reflections. The file SHALL be
generated on request and not stored. Neither SHALL require a connected calendar.

#### Scenario: Downloading a round

- **WHEN** the owner downloads a round's calendar file
- **THEN** it is a valid iCalendar event with the round's time and company and no prep notes

### Requirement: Rounds go with their application and their account

Deleting an application SHALL delete its rounds. Account deletion SHALL erase every round. The data
export SHALL include every round. The store SHALL be declared in the data inventory before it is
written. Spans SHALL carry round ids, kinds, statuses and counts only.

#### Scenario: Deleting an application with rounds

- **WHEN** the owner deletes an application with two rounds
- **THEN** neither round remains and neither appears on the calendar

### Requirement: The calendar shows reminders

The schedule SHALL include the owner's reminders in the window, open and done, and the Calendar
SHALL show a reminder with a time at its time and one without as an all-day item, identified by an
icon and text, with done reminders marked. Opening a reminder SHALL offer done, snooze, edit and,
when it is on an application, open the application.

#### Scenario: An all-day reminder

- **WHEN** the owner has a reminder due Thursday with no time
- **THEN** the calendar shows it as an all-day item on Thursday

### Requirement: The calendar follows the account's time zone

The calendar's days, its hours, its "today" and the window it reads SHALL be those of the owner's account zone, whatever the device's zone. A date without a time SHALL be shown on that same date in every zone.

#### Scenario: The device is in another zone

- **WHEN** an owner whose account zone is Atlantic Standard Time opens the week view on a device set to Tokyo
- **THEN** a round at 22:00 on Thursday, Atlantic Standard Time, is drawn on Thursday at 22:00, and "today" is the current date in Atlantic Standard Time

#### Scenario: A deadline keeps its date

- **WHEN** an application's deadline is 14 March and the owner changes their zone
- **THEN** the deadline is still shown on 14 March
