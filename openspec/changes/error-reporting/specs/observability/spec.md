# observability — Delta

## MODIFIED Requirements

### Requirement: Unhandled failures are reported with their context

Both runtime surfaces SHALL report failures to an error-tracking service, each report carrying the
stack trace, the deployment environment, the release, and — when the failure occurred while serving
an authenticated caller — the account identifier. This SHALL include failures the API handles
itself — a failure turned into an error response, an error event on a stream, or a refund — which
SHALL be reported with the process and step they occurred in. A failure in a follow-up operation
SHALL be reported, never discarded.

Expected outcomes SHALL be an explicit list — a rejected credential, a refused quota or rate limit,
a declined payment, payments switched off, an unsupported upload, a malformed request — and SHALL
NOT be reported. Every other error SHALL be reported, including domain errors that are not on that
list. Every domain error SHALL map to a deliberate response status, and an error response SHALL
carry the report's reference when one was made.

When the reporting service is not configured, the system SHALL run unchanged and SHALL NOT fail,
degrade, or log repeatedly because of it.

#### Scenario: A server failure is reported

- **WHEN** a request handler raises an error that is not an expected outcome
- **THEN** the failure is reported with its stack trace, environment, release, and the account
  identifier, and the caller still receives the API's normal error response

#### Scenario: A handled failure is reported

- **WHEN** a run's analysis fails and the route answers `analyze_failed`
- **THEN** the failure is reported, tagged with the process and the run, and the response carries
  the report's reference

#### Scenario: A failure on a stream is reported

- **WHEN** a rewrite fails after its stream has started and the client receives an `error` event
- **THEN** the failure is reported, tagged with the process and the run

#### Scenario: A failed follow-up write is reported

- **WHEN** marking a run as failed itself fails
- **THEN** that failure is reported rather than discarded

#### Scenario: A model failure is a failure

- **WHEN** a model's output is still invalid after its repair attempts
- **THEN** the failure is reported and the caller receives `502`

#### Scenario: Expected outcomes are not failures

- **WHEN** a request is rejected for missing authentication, exhausted quota, a rate limit, or an
  invalid body
- **THEN** no failure is reported, because the system behaved as designed

#### Scenario: A browser crash is reported and the user is not left blank

- **WHEN** a rendering error escapes the application's components
- **THEN** the failure is reported and the user is shown a recovery affordance rather than an
  empty page

#### Scenario: Unconfigured reporting is inert

- **WHEN** the system starts with no reporting destination configured
- **THEN** it initializes no reporter, sends nothing, and every instrumented path behaves exactly
  as it would without instrumentation
