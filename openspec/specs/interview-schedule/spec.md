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
