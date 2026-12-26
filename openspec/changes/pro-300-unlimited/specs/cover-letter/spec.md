# cover-letter (delta)

## MODIFIED Requirements

### Requirement: Generation is owner-scoped and metered in the same transaction

The cover-letter generation endpoint SHALL be scoped to the authenticated owner and SHALL reserve
usage quota in the **same transaction** that creates the letter, using the existing usage meter,
so the billable LLM call is never reachable un-metered. A caller SHALL only generate for a run they
own. When nothing covers the letter — the plan, the credit that paid for its resume, or a unit the
account still holds — the request SHALL be rejected before any LLM call is made.

#### Scenario: Unauthenticated generation is rejected

- **WHEN** the generation endpoint is called without a valid identity
- **THEN** it responds 401 and makes no LLM call

#### Scenario: Generating for another user's run is refused

- **WHEN** an authenticated user requests generation for a run owned by a different user
- **THEN** the request is refused and no letter is generated

#### Scenario: Exhausted quota blocks before spend

- **WHEN** nothing the caller holds covers the letter
- **THEN** the request is rejected before any LLM call and no letter is created

#### Scenario: Successful generation consumes quota atomically

- **WHEN** generation succeeds
- **THEN** the quota reservation and the created letter are committed together
