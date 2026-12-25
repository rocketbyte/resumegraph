# user-profile Specification

## Purpose

TBD - created by archiving change auth-accounts. Update Purpose after archive.

## Requirements

### Requirement: User profile schema and store

`libs/core` SHALL define a `UserProfile` schema (`uid`, optional `email`, **optional `first_name`
and `last_name`**, `created_at`) with the email **and the names** marked as personal data, and a
`ProfileStore` port to get and upsert a profile keyed by `uid`. The TypeScript types SHALL be
inferred from the schema. The names SHALL remain optional — no flow may require a user to have
supplied one — and SHALL be length-capped.

#### Scenario: Profile validates

- **WHEN** a `UserProfile` with a `uid` and `created_at` is parsed
- **THEN** parsing succeeds and the type is inferred from the schema

#### Scenario: A profile without names is valid

- **WHEN** a profile carrying no `first_name` or `last_name` is parsed
- **THEN** parsing succeeds

#### Scenario: An over-long name is rejected

- **WHEN** a name longer than the cap is parsed
- **THEN** parsing fails

#### Scenario: Store is keyed by uid

- **WHEN** a profile is upserted and then fetched by its `uid`
- **THEN** the same profile is returned

### Requirement: Profile is upserted on first authenticated access

The API SHALL ensure a `UserProfile` exists for the authenticated caller, creating it on first
access (setting `created_at` once) and returning it from `GET /me`. The response SHALL be scoped
to the caller.

#### Scenario: First access creates the profile

- **WHEN** an authenticated user calls `GET /me` for the first time
- **THEN** a profile is created for their `uid` and returned

#### Scenario: Subsequent access preserves created_at

- **WHEN** the same user calls `GET /me` again
- **THEN** the returned profile keeps its original `created_at`

#### Scenario: Profile is owner-scoped

- **WHEN** `GET /me` is called
- **THEN** it returns only the calling user's profile

### Requirement: The owner can update their display names

The API SHALL expose an owner-scoped update of the caller's profile accepting **only** the display
names, and SHALL return the updated profile. Server-owned fields — the identifier, the email, and
the creation time — SHALL NOT be writable through it, and a request attempting to set them SHALL
be rejected rather than partially applied. Names SHALL be trimmed, and an empty value SHALL clear
the field rather than store an empty name. An unauthenticated request SHALL be rejected.

#### Scenario: Names are saved and returned

- **WHEN** a signed-in user submits a first and last name
- **THEN** the update succeeds and the response carries the updated profile

#### Scenario: Server-owned fields are refused

- **WHEN** an update attempts to set the identifier, email, or creation time
- **THEN** the request is rejected and no field is changed

#### Scenario: Creation time survives an update

- **WHEN** a profile that already exists is updated
- **THEN** its original creation time is unchanged

#### Scenario: An empty name clears it

- **WHEN** an update submits an empty name
- **THEN** the stored profile carries no name rather than an empty one

#### Scenario: Unauthenticated update is rejected

- **WHEN** the update is called without a valid identity
- **THEN** it responds 401 and writes nothing

#### Scenario: One user cannot update another's profile

- **WHEN** a signed-in user submits an update
- **THEN** only their own profile is written, identified by their verified caller identity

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
