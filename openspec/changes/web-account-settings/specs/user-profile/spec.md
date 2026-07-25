## MODIFIED Requirements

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

## ADDED Requirements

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
