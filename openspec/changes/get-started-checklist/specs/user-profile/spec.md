# user-profile — Delta

## MODIFIED Requirements

### Requirement: User profile schema and store

`libs/core` SHALL define a `UserProfile` schema (`uid`, optional `email`, `first_name`,
`last_name`, `locale`, `weekly_application_goal` and `get_started_closed_at`, and `created_at`),
the email and names marked as personal data, and a `ProfileStore` port to get and upsert a
profile keyed by `uid`. Types SHALL be inferred from the schema. Names SHALL stay optional and
length-capped; `locale` SHALL be a supported code; `get_started_closed_at` SHALL be server-owned.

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

- **WHEN** a profile carrying a `get_started_closed_at` ISO timestamp is parsed
- **THEN** parsing succeeds, and a profile without it is valid too (absent means the Get started
  checklist has not closed; the field holds nothing personal)

#### Scenario: The closing time is not client-writable

- **WHEN** the owner's profile update request carries `get_started_closed_at`
- **THEN** the request is rejected and the profile is unchanged

#### Scenario: Store is keyed by uid

- **WHEN** a profile is upserted and then fetched by its `uid`
- **THEN** the same profile is returned
