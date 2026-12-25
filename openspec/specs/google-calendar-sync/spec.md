# google-calendar-sync Specification

## Purpose

Keeps the owner's interviews and their Google calendar in step, in both directions, while the owner decides which Google events enter the app.

## Requirements

### Requirement: The owner can connect their Google calendar

The Calendar page SHALL offer to connect the owner's main Google calendar when none is connected. Connecting SHALL use Google's own consent page and SHALL ask only for permission to see and change events on calendars the owner owns. A connection SHALL be completed only by the signed-in account that began it, within ten minutes, and once. A guest SHALL NOT be able to connect. While the feature is not configured, no part of it SHALL be shown.

#### Scenario: Connecting

- **WHEN** the owner chooses Connect Google Calendar and grants the permission
- **THEN** they return to the Calendar, which shows the connected calendar's name and begins the first sync

#### Scenario: Permission refused

- **WHEN** the owner cancels on Google's page or leaves the calendar permission unticked
- **THEN** they return to the Calendar with nothing connected and a message saying that access was not granted

#### Scenario: A connection begun by someone else

- **WHEN** a signed-in owner opens a return address produced for another account
- **THEN** nothing is connected to either account

### Requirement: Google credentials are protected

The credentials Google grants SHALL be stored encrypted, bound to their account, with the key held outside the database. They SHALL NOT appear in a response, an export, a log, a trace or an error report. The one-time code in the return address SHALL be removed from the address before any analytics or error reporting can read it.

#### Scenario: Reading the connection

- **WHEN** the app reads the state of the connection or the owner exports their data
- **THEN** the answer holds the calendar's name, state and last sync, and no credential

### Requirement: Google events arrive as suggestions

While connected, the system SHALL store as a suggestion each timed event on the owner's main calendar that starts between now and 180 days ahead. It SHALL leave out events the owner declined, events the app created or already holds, dismissed events, all-day events and Google's special event types.

#### Scenario: A new invitation

- **WHEN** an interview invitation for next Tuesday appears in the owner's Google calendar
- **THEN** a suggestion for that time is stored

### Requirement: A suggestion holds little and follows its event

A suggestion SHALL hold only the event's title, start, end, time zone, place and meeting link, and the identifiers needed to sync it. It SHALL follow changes made in Google, SHALL be removed when the event is deleted there, and SHALL expire seven days after the event ends.

#### Scenario: Guests are not stored

- **WHEN** an invitation with five guests and a description becomes a suggestion
- **THEN** neither the guests nor the description is stored

#### Scenario: The event moves before the owner decides

- **WHEN** a suggested event is moved to Wednesday in Google
- **THEN** the suggestion moves to Wednesday and is not duplicated

### Requirement: The menu shows how many suggestions wait

The Calendar item in the app's navigation SHALL show the number of upcoming suggestions when there are any, named for screen readers. The number SHALL be read when the app opens and when it regains focus, and SHALL change as soon as the owner adds or dismisses one.

#### Scenario: Opening the app with events waiting

- **WHEN** the owner opens the app and three suggestions wait
- **THEN** the Calendar menu item shows 3

#### Scenario: Nothing waiting

- **WHEN** no suggestion waits or no calendar is connected
- **THEN** the Calendar menu item shows no number

### Requirement: Suggestions are shown faded in their place

The Calendar SHALL show each suggestion at its time in the owner's account time zone, in every view, faded and labelled as a suggestion so that it is not told apart by opacity alone, with its text still readable. Each SHALL offer **Add** and **Dismiss**: on the event itself where it has room, and in its details otherwise. Both actions SHALL work by keyboard and touch.

#### Scenario: An event from another time zone

- **WHEN** an event is set in Google for 10:00 America/Chicago in January and the owner's zone is Atlantic Standard Time
- **THEN** its suggestion is drawn at 12:00

#### Scenario: A crowded month

- **WHEN** a suggestion is a single line in the month view
- **THEN** opening it shows its details with Add and Dismiss

### Requirement: Adding a suggestion makes it an event

Adding a suggestion SHALL turn it into a normal event at the same time, SHALL draw it without fading, and SHALL open its side panel to attach an application and complete its details. The event SHALL be saved before the panel opens, so that closing the panel keeps it. An event MAY stay without an application, and one SHALL be attachable later, which SHALL be recorded in that application's activity. Adding the same suggestion twice SHALL create one event.

#### Scenario: Attaching an application

- **WHEN** the owner adds a suggestion and chooses an application in the panel
- **THEN** the event appears on that application's Interviews tab and in its activity

#### Scenario: No application yet

- **WHEN** the owner adds a suggestion and closes the panel
- **THEN** the event stays on the calendar unfaded, under its own title, and can be opened and edited later

### Requirement: Dismissing a suggestion removes it for good

Dismissing SHALL delete the stored event and SHALL keep only an unreadable marker of its identity, so that later syncs do not bring it back. Dismissing one occurrence of a repeating event SHALL dismiss the whole series, and the app SHALL say so. Dismissing SHALL NOT change anything in Google.

#### Scenario: Dismissed and synced again

- **WHEN** the owner dismisses a suggestion and the calendar syncs again, in full
- **THEN** the suggestion does not return and the event is still in Google

#### Scenario: A weekly meeting

- **WHEN** the owner dismisses one occurrence of a weekly meeting
- **THEN** every occurrence leaves the calendar

### Requirement: Events scheduled in the app appear in Google

While connected, scheduling a round SHALL create an event in the owner's Google calendar, and rescheduling, editing, cancelling or deleting that round SHALL update or remove it. Connecting SHALL also send the upcoming rounds already scheduled. For a synced round the app SHALL link to its Google event instead of offering to add it again.

#### Scenario: Scheduling an interview

- **WHEN** a connected owner schedules a technical interview for Thursday at 14:00
- **THEN** the event is in their Google calendar at that instant, and the round's actions offer to open it there

### Requirement: The app sends Google only what the event needs

An event sent to Google SHALL carry the round's kind or title, company, role, time, place, meeting link and a link to the application. It SHALL NOT carry prep notes or a reflection. Google SHALL NOT be asked to email anyone.

#### Scenario: A round with notes

- **WHEN** a round with prep notes is sent to Google
- **THEN** the event there holds no notes and nobody receives an email

### Requirement: Saving never waits for Google

Saving a round in the app SHALL NOT depend on Google answering. A change that could not be sent SHALL be retried, and SHALL result in one event however often it is sent.

#### Scenario: Google is unavailable

- **WHEN** Google does not answer while a round is saved
- **THEN** the round is saved, the owner is not blocked, and one event appears in Google once it answers again

### Requirement: Changes made in Google appear in the app

A change made in Google to the time, length, title or place of an event the app holds SHALL be applied to it, and its application, kind, notes and reflection SHALL be kept. When the event is deleted in Google, a scheduled round SHALL be marked cancelled, not deleted. A completed round SHALL NOT be changed by Google. A change the app itself sent SHALL NOT come back as a change or a suggestion.

#### Scenario: The recruiter moves the interview

- **WHEN** an event the owner added is moved to Friday at 09:00 in Google
- **THEN** the app shows it on Friday at 09:00 with its application and notes intact, and its application's activity records the reschedule

#### Scenario: Deleted in Google

- **WHEN** a scheduled event is deleted in Google
- **THEN** the round is shown cancelled in the app and its prep notes are kept

### Requirement: The app never harms an event it does not own

An event organized by someone else SHALL be changed in the app only in what belongs to the app: its application, kind, format and notes. Its time, title and place SHALL be shown as managed in Google, with a link to open it there. Deleting or cancelling in the app an event that came from Google SHALL leave Google's event in place, and SHALL keep it from being suggested again.

#### Scenario: An invitation from a recruiter

- **WHEN** the owner opens an added event that a recruiter organized
- **THEN** the time cannot be edited, and the panel links to the event in Google Calendar

#### Scenario: Deleting an added event

- **WHEN** the owner deletes in the app an event that came from Google
- **THEN** it leaves the app, stays in Google, and is not suggested again

### Requirement: Simultaneous changes resolve to one result

When the same event was changed in both places since they last agreed, a field changed in only one place SHALL keep that change, and a field changed in both SHALL take the later one. The app SHALL NOT overwrite a version of the event it has not read.

#### Scenario: Different fields

- **WHEN** the owner changes the place in the app while the time is moved in Google
- **THEN** both show the new place and the new time

#### Scenario: The same field

- **WHEN** the time was changed in the app at 10:00 and in Google at 10:05, before either synced
- **THEN** both show the time set at 10:05

### Requirement: The calendar stays in step without the owner

While connected, the system SHALL sync when Google announces a change, when the owner opens the app after more than five minutes without a sync, when they choose **Sync now**, and at least every six hours in any case. The system SHALL renew Google's notifications before they expire. Overlapping syncs of one account SHALL run as one. When Google can no longer continue from the last sync, the system SHALL read the calendar again in full, without losing added events or bringing back dismissed ones.

#### Scenario: A lost notification

- **WHEN** Google's notification of a change never arrives
- **THEN** the change is in the app within six hours, or as soon as the owner opens it

#### Scenario: Starting over

- **WHEN** Google rejects the saved sync position
- **THEN** a full read follows, added events keep their applications, and no event appears twice

### Requirement: A broken connection is shown and can be repaired

When Google refuses the stored access, the system SHALL stop calling Google for that account and the Calendar and Settings SHALL ask the owner to reconnect. The app's own events SHALL keep working. Reconnecting the same calendar SHALL keep added and dismissed events as they were and SHALL send the changes made in between. A temporary failure SHALL be retried with growing delays and SHALL NOT ask the owner to reconnect.

#### Scenario: Access withdrawn at Google

- **WHEN** the owner removes the app's access in their Google account
- **THEN** the next sync marks the connection as needing attention and the Calendar offers Reconnect

### Requirement: The owner can disconnect

The owner SHALL be able to disconnect in Settings after being told what happens. Disconnecting SHALL stop notifications, withdraw the access at Google, and delete the stored credentials, suggestions, dismissal markers and waiting changes. Events the owner added or scheduled SHALL stay in the app, and events already in Google SHALL stay there. Deleting the account SHALL do the same and erase the app's events with it. Disconnecting SHALL complete in the app even when Google cannot be reached.

#### Scenario: Disconnecting

- **WHEN** the owner disconnects
- **THEN** suggestions and the menu number disappear, added events remain, and later changes in Google do not reach the app

### Requirement: Notifications from Google are verified

The address that receives Google's notifications SHALL accept one only when its channel and secret match a current connection, SHALL give the same answer to every other request, and SHALL take from it only that something changed. Records of syncing SHALL carry ids, counts, states and durations, and never an event's title, place, link or time.

#### Scenario: A forged notification

- **WHEN** a request with an unknown channel or a wrong secret reaches the address
- **THEN** no sync starts and the answer reveals nothing about any account
