## ADDED Requirements

### Requirement: User profile schema and store

`libs/core` SHALL define a `UserProfile` schema (`uid`, optional `email`, `created_at`) with the
email marked as personal data, and a `ProfileStore` port to get and upsert a profile keyed by
`uid`. The TypeScript types SHALL be inferred from the schema.

#### Scenario: Profile validates

- **WHEN** a `UserProfile` with a `uid` and `created_at` is parsed
- **THEN** parsing succeeds and the type is inferred from the schema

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
