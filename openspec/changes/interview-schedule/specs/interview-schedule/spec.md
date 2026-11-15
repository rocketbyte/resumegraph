# interview-schedule — Delta

## ADDED Requirements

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
viewer's, and SHALL be stored as an instant with that zone. A round SHALL be displayed in the
viewer's local time and, when its own zone differs, also in its own. A time that does not exist in
the zone because of a daylight-saving change SHALL be moved to the next valid time and the owner
SHALL be told; an ambiguous time SHALL take the earlier offset.

#### Scenario: An interview in another zone

- **WHEN** a viewer in Europe/Berlin opens a round arranged for 10:00 America/Chicago
- **THEN** it shows 17:00 local time and 10:00 Chicago time

#### Scenario: A time in the daylight-saving gap

- **WHEN** a round is entered at 02:30 on the night clocks skip from 02:00 to 03:00
- **THEN** it is saved at 03:00 and the form says the time was adjusted

### Requirement: The schedule is read across applications as summaries

The API SHALL return, for a window of at most 62 days, the owner's interview rounds and application
deadlines that fall in it, across all non-archived applications, each with its application's id,
role and company. Cancelled rounds SHALL be included and marked. A schedule item SHALL NOT carry
prep notes or a reflection.

#### Scenario: Reading a month

- **WHEN** the owner reads the schedule for October
- **THEN** it holds every round and deadline in October across their active applications, and no
  prep notes

#### Scenario: A window too wide

- **WHEN** the schedule is requested for a window of 90 days
- **THEN** the request is refused as invalid

### Requirement: The Calendar shows the schedule by month, week or agenda

The sidebar's first group, beside Documents and Applications, SHALL include **Calendar**
(`app-menu-wizard-style`, #159). The Calendar section SHALL show the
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
and a link to the application page, and SHALL NOT carry prep notes or reflections. The file SHALL be generated on request and not stored. No calendar account SHALL be
connected.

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
