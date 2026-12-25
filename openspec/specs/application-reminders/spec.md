# application-reminders Specification

## Purpose

TBD - created by archiving change application-reminders. Update Purpose after archive.

## Requirements

### Requirement: The owner can set reminders

The owner SHALL be able to create a reminder with a title and a due date or due date and time,
optionally on an application, and SHALL be able to edit it, mark it done, reopen it, snooze it
(to tomorrow, in three days, or next week) and delete it. A reminder due on a date without a time
SHALL NOT be given a time. An account SHALL hold at most 500 open reminders. Reminder routes SHALL
be owner-scoped and SHALL refuse a guest.

#### Scenario: A reminder for this Friday

- **WHEN** the owner adds a reminder due Friday with no time on an application
- **THEN** it is listed for Friday with no time and is shown on that application

#### Scenario: Snoozing

- **WHEN** the owner snoozes a reminder due today by three days
- **THEN** it is due three days from today

### Requirement: Next actions are suggested by fixed rules over the tracker's own data

The system SHALL derive suggestions on read, without a model, from these rules and no others:
**follow up** on an application in Applied or Screening whose stage has not changed for seven days
and that has no open follow-up reminder; **send a thank-you** for a round completed or ended within
three days with no thank-you recorded; **apply before the deadline** for an application in Saved
whose deadline is within three days; **record the outcome** of a round still scheduled more than a
day after it ended; and **close it out** for an application in Applied unchanged for thirty days.
Days SHALL be counted in the owner's time zone. Suggestions SHALL NOT be stored.

A suggestion SHALL be shown as a suggestion, distinct from the owner's own reminders.

#### Scenario: A quiet application

- **WHEN** an application has been in Applied for eight days with no open follow-up
- **THEN** a follow-up suggestion is shown for it

#### Scenario: Recording the thank-you clears the suggestion

- **WHEN** the owner records that a thank-you was sent for a round with a thank-you suggestion
- **THEN** the suggestion is no longer shown

#### Scenario: No suggestion without the data

- **WHEN** an application has no deadline
- **THEN** no deadline suggestion is ever shown for it

### Requirement: A suggestion can be accepted or dismissed for its occasion

Accepting a suggestion SHALL perform its one action: a follow-up or thank-you becomes a reminder
due today; a deadline opens the application; a record-outcome opens the round; a close-out moves the
application to No response. Dismissing a suggestion SHALL stop it being shown for that occasion
only: a follow-up dismissed during one quiet period SHALL be suggested again after the next stage
change has gone quiet. Dismissals SHALL be kept with the application and deleted with it.

#### Scenario: Dismissing a follow-up

- **WHEN** the owner dismisses a follow-up suggestion
- **THEN** it is not shown again until the application changes stage and goes quiet again

#### Scenario: Closing out

- **WHEN** the owner accepts a close-out suggestion
- **THEN** the application moves to No response

### Requirement: Up next gathers what is overdue, due today and due this week

The system SHALL provide one summary of the owner's overdue, today's and this week's interview
rounds, reminders and suggestions, with the counts of overdue and today's items, computed in the
owner's time zone. Each item SHALL carry its own action — join, done, snooze, accept, dismiss or
open.

#### Scenario: A morning with an interview and a reminder

- **WHEN** the owner has a round at 10:00 today and a reminder due today
- **THEN** both are under Today, the round offering Join and the reminder offering Done

### Requirement: Reminders go with their application and their account

Deleting an application SHALL delete its reminders. Account deletion SHALL erase every reminder.
The data export SHALL include every reminder. The store SHALL be declared in the data inventory
before it is written. Spans SHALL carry reminder ids, suggestion kinds and counts only, never a
title.

#### Scenario: Deleting an application with reminders

- **WHEN** the owner deletes an application with an open reminder
- **THEN** the reminder is gone and is not counted anywhere
