# user-profile — Delta

## MODIFIED Requirements

### Requirement: User profile schema and store

`libs/core` SHALL define a `UserProfile` schema (`uid`, optional `email`, **optional `first_name`
and `last_name`**, **optional `locale`**, optional `weekly_application_goal`, **optional
`get_started_closed_at`**, `created_at`) with the email **and the names** marked as personal data,
and a `ProfileStore` port to get and upsert a profile keyed by `uid`. The TypeScript types SHALL
be inferred from the schema. The names SHALL remain optional — no flow may require a user to have
supplied one — and SHALL be length-capped. The `locale` SHALL be one of the supported locale
codes; it is a preference, not personal data, and SHALL remain optional.
`get_started_closed_at` SHALL be an ISO timestamp recording when the account's Get started
checklist closed (`get-started`); it is server-owned, holds nothing personal, and SHALL remain
optional, absent meaning the checklist has not closed.

#### Scenario: Profile validates

- **WHEN** a `UserProfile` with a `uid` and `created_at` is parsed
- **THEN** parsing succeeds and the type is inferred from the schema

#### Scenario: A profile without names is valid

- **WHEN** a profile carrying no `first_name` or `last_name` is parsed
- **THEN** parsing succeeds

#### Scenario: An over-long name is rejected

- **WHEN** a name longer than the cap is parsed
- **THEN** parsing fails

#### Scenario: A profile without a locale is valid

- **WHEN** a profile carrying no `locale` is parsed
- **THEN** parsing succeeds

#### Scenario: An unsupported locale is rejected

- **WHEN** a profile carrying a `locale` that is not a supported code is parsed
- **THEN** parsing fails

#### Scenario: A profile records when its checklist closed

- **WHEN** a profile carrying a `get_started_closed_at` timestamp is parsed
- **THEN** parsing succeeds, and a profile without it is valid too

#### Scenario: The closing time is not client-writable

- **WHEN** the owner's profile update request carries `get_started_closed_at`
- **THEN** the request is rejected and the profile is unchanged

#### Scenario: Store is keyed by uid

- **WHEN** a profile is upserted and then fetched by its `uid`
- **THEN** the same profile is returned
