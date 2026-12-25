## ADDED Requirements

### Requirement: The account has a time zone

The profile SHALL hold the owner's time zone as an IANA name that the platform can format. The owner SHALL be able to change it, and an unknown name SHALL be refused. When the owner has not chosen one, their zone SHALL be Atlantic Standard Time, `America/Santo_Domingo`, and the profile SHALL still show that no choice was made.

Wherever a requirement speaks of the owner's or the viewer's time zone, it SHALL mean this zone.

#### Scenario: A new account

- **WHEN** an owner who has never chosen a zone opens the calendar
- **THEN** times are shown in Atlantic Standard Time

#### Scenario: Choosing a zone

- **WHEN** the owner chooses Europe/Madrid
- **THEN** the choice is saved to the account and applies on every device they sign in on

#### Scenario: An unknown zone

- **WHEN** a profile update carries the zone "Mars/Olympus"
- **THEN** it is refused as invalid and the saved zone is unchanged
