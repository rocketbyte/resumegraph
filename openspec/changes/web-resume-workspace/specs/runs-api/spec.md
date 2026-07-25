## MODIFIED Requirements

### Requirement: Owner-scoped access to runs

Every run operation SHALL be scoped to the authenticated owner, so a caller SHALL only read or
mutate runs owned by that caller. `GET /runs/:id` SHALL return the run status and result to its
owner and SHALL NOT return a run owned by another user. In addition, `GET /runs` SHALL return a
list of the caller's own runs as **summaries only** — `{ id, created_at, target_role?,
match_score?, status }` — ordered most recent first, and the `RunStore` SHALL expose a
`listByOwner` operation backing it. The list SHALL NOT include resume text or interview answers,
and SHALL NOT include runs owned by another user.

#### Scenario: A user cannot read another user's run

- **WHEN** `GET /runs/:id` requests a run owned by a different user
- **THEN** the API does not return that run

#### Scenario: Owner sees only their own runs in the list

- **WHEN** an authenticated user calls `GET /runs`
- **THEN** the response contains only that caller's runs, as summaries, newest first

#### Scenario: The list never leaks resume text

- **WHEN** `GET /runs` returns run summaries
- **THEN** no resume text or interview answers appear in the response

#### Scenario: An unauthenticated list request is rejected

- **WHEN** `GET /runs` is called without a valid identity
- **THEN** the API responds 401 and returns no runs
