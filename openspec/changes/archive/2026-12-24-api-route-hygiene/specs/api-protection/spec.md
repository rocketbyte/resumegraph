## ADDED Requirements

### Requirement: A rejected request body is described one way

Every route that validates a JSON body SHALL answer an invalid one with `400` and
`{ error: 'invalid_request', issues }`, where each issue holds only the failing `path` (dot-joined)
and a `message`. The response SHALL NOT echo any part of the submitted body.

#### Scenario: A malformed body

- **WHEN** a client sends a body that fails the route's schema
- **THEN** the response is `400` with `error: 'invalid_request'` and issues of `{ path, message }`

#### Scenario: A body that is not JSON

- **WHEN** a client sends a body that cannot be parsed as JSON
- **THEN** the response is the same `400 invalid_request`, not a `500`

### Requirement: A failed read is not reported as missing data

A route SHALL NOT turn a failed store read into an answer that says the data does not exist. A read
the route cannot do without SHALL fail the request and be reported; a read it can do without SHALL be
reported and then degraded.

#### Scenario: The career profile cannot be read

- **WHEN** a cover letter is requested from a posting and the career profile read fails
- **THEN** the failure is reported and the response is a `500` with a reference, not
  `409 no_career_profile`
