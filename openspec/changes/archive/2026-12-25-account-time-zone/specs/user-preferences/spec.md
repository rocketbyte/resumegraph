## ADDED Requirements

### Requirement: Time zone control

The Preferences section of Settings SHALL show the account's time zone, with its city, its current offset from UTC and the current time there. The owner SHALL be able to search the zones by city or name and choose one. The choice SHALL apply at once, without a reload, and if it cannot be saved the control SHALL say so and return to the saved zone.

#### Scenario: Changing the zone

- **WHEN** the owner searches for "Madrid" and chooses it
- **THEN** the control shows Madrid with its offset and current time, and the calendar shows its events at Madrid times

#### Scenario: The change is not saved

- **WHEN** saving the zone fails
- **THEN** the control shows the previous zone and says the change was not saved

### Requirement: The device's time zone is offered once

When the owner has never chosen a zone and the device's current offset differs from the account's, the Calendar SHALL offer to use the device's zone. Accepting SHALL save it, and declining SHALL save the current zone, so that the offer is not made again on any device. The app SHALL NOT change the zone without the owner's choice.

#### Scenario: An owner in Chicago

- **WHEN** an owner who has never chosen a zone opens the Calendar on a device set to Chicago
- **THEN** the page offers to use Chicago time, and accepting it moves every event to its Chicago time

#### Scenario: Keeping the default

- **WHEN** the owner declines the offer
- **THEN** times stay in Atlantic Standard Time and the offer does not return
