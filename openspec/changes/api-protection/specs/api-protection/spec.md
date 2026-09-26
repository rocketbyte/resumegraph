# api-protection — Delta

## ADDED Requirements

### Requirement: Request bodies are bounded before they are read

The API SHALL refuse a request body larger than its route's limit before reading it into memory,
with `413`. Upload routes (`POST /intake/resume`, `POST /career-profile/sources`) SHALL allow 7 MB;
every other route SHALL allow 1 MB. The limit SHALL hold when the `Content-Length` header is
absent or understates the body.

#### Scenario: An oversized upload is refused unread

- **WHEN** a request to `POST /intake/resume` carries an 8 MB body
- **THEN** the API responds `413` without parsing it

#### Scenario: A JSON route has a small limit

- **WHEN** a request to `PATCH /me` carries a 2 MB body
- **THEN** the API responds `413`

### Requirement: Expensive unmetered work is rate limited per account

The API SHALL limit, per account per hour, the routes that do costly work without drawing on the
allowance — upload and text extraction, career profile source addition, PDF export, and rewriting
a run (`POST /runs/:id/answers`, which re-runs the most expensive model call on an allowance already
spent) — counted in a store shared by every instance. A request over the limit SHALL be refused with `429` and a
`Retry-After` header giving the seconds until the window resets. Limits SHALL be configurable per
environment. If the counter store is unavailable the request SHALL proceed and the failure SHALL
be reported.

#### Scenario: The limit is enforced across instances

- **WHEN** an account exceeds the hourly export limit, with requests served by different instances
- **THEN** the request over the limit is refused with `429` and `Retry-After`

#### Scenario: Another account is unaffected

- **WHEN** one account is rate limited
- **THEN** another account's requests to the same route succeed

#### Scenario: An unavailable counter does not cause an outage

- **WHEN** the counter store cannot be reached
- **THEN** the request is served and the counter failure is reported

### Requirement: The service has a bounded footprint

The deployed function SHALL declare a maximum instance count, so that no traffic pattern can
scale the service beyond a known ceiling.

#### Scenario: The function declares its ceiling

- **WHEN** the function's deploy options are inspected
- **THEN** they declare a maximum instance count

### Requirement: Responses carry security headers

Every API response SHALL carry `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: no-referrer`, `Strict-Transport-Security`, and `Cache-Control: no-store`.

#### Scenario: A JSON response is hardened

- **WHEN** any route responds
- **THEN** the response carries each of those headers
