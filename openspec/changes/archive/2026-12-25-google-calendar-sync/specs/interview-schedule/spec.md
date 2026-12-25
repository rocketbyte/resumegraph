## MODIFIED Requirements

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

### Requirement: A round can be added to the candidate's own calendar without connecting it

The owner SHALL be able to download a round as an iCalendar file and to open a pre-filled Google
Calendar event. Both SHALL carry the round's kind, company, role, time, location and meeting link
and a link to the application page, and SHALL NOT carry prep notes or reflections. The file SHALL be
generated on request and not stored. Neither SHALL require a connected calendar.

#### Scenario: Downloading a round

- **WHEN** the owner downloads a round's calendar file
- **THEN** it is a valid iCalendar event with the round's time and company and no prep notes
