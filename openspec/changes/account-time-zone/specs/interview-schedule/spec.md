## ADDED Requirements

### Requirement: The calendar follows the account's time zone

The calendar's days, its hours, its "today" and the window it reads SHALL be those of the owner's account zone, whatever the device's zone. A date without a time SHALL be shown on that same date in every zone.

#### Scenario: The device is in another zone

- **WHEN** an owner whose account zone is Atlantic Standard Time opens the week view on a device set to Tokyo
- **THEN** a round at 22:00 on Thursday, Atlantic Standard Time, is drawn on Thursday at 22:00, and "today" is the current date in Atlantic Standard Time

#### Scenario: A deadline keeps its date

- **WHEN** an application's deadline is 14 March and the owner changes their zone
- **THEN** the deadline is still shown on 14 March

## MODIFIED Requirements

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
