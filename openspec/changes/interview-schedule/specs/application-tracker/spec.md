# application-tracker — Delta

## ADDED Requirements

### Requirement: The application page has an Interviews tab

The application page SHALL have an **Interviews** tab listing upcoming rounds soonest first and past
rounds most recent first, each with its kind, local time (and own zone when different), format and,
on demand, prep notes or reflection. A round whose time has passed while still
scheduled SHALL ask how it went, offering to complete it with a reflection or cancel it. A
completed round SHALL offer to record that a thank-you was sent.

#### Scenario: A round that has just happened

- **WHEN** the owner opens the Interviews tab an hour after a scheduled round ended
- **THEN** the round asks how it went

### Requirement: Scheduling the first round suggests moving the stage

Scheduling a round on an application in Saved, Applied or Screening SHALL offer, in place, to move
the application to Interviewing, and SHALL NOT move it without the owner's choice.

#### Scenario: First round on a screening application

- **WHEN** the owner schedules a round on an application in Screening
- **THEN** the page offers to move it to Interviewing and the stage stays Screening until accepted

### Requirement: Cards show the next round

A board card and a list row SHALL show the day and local time of the application's next scheduled
round, when there is one.

#### Scenario: A card with a round on Tuesday

- **WHEN** an application has a round scheduled for Tuesday at 10:00
- **THEN** its card shows Tuesday 10:00
