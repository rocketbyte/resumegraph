# observability Specification

## Purpose

TBD - created by archiving change sentry-observability. Update Purpose after archive.

## Requirements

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

### Requirement: One trace spans the browser interaction and the work it caused

The system SHALL produce a single distributed trace linking a browser interaction to the API
request it issued and to the work that request performed. The browser SHALL propagate trace
context on requests to the product's own API and SHALL NOT propagate it to any other destination.
The API SHALL continue an incoming trace rather than starting a new one, and SHALL allow the trace
context headers through its cross-origin policy.

#### Scenario: A browser request and its server work share one trace

- **WHEN** the application calls the API from the browser
- **THEN** the resulting server-side trace is a continuation of the browser's trace, and both are
  viewable as one end-to-end timeline

#### Scenario: Trace context does not reach third parties

- **WHEN** the browser issues a request to a destination that is not the product's API
- **THEN** no trace context is attached to it

#### Scenario: The cross-origin policy admits trace context

- **WHEN** the browser preflights an API request carrying trace context headers
- **THEN** the policy permits those headers, and the request proceeds

#### Scenario: A server-only request still produces a trace

- **WHEN** a request arrives with no incoming trace context
- **THEN** the API starts a trace of its own rather than recording nothing

### Requirement: Traces resolve to routes, not to individual resources

Server-side traces SHALL be identified by the matched route rather than the concrete request path,
so that requests to the same endpoint for different resources aggregate together. Health and
liveness probes SHALL NOT be traced.

#### Scenario: Requests for different resources aggregate

- **WHEN** two requests reach the same endpoint for two different run identifiers
- **THEN** both are recorded under the same route identity rather than as two distinct endpoints

#### Scenario: Probes are not traced

- **WHEN** the health endpoint is called
- **THEN** no trace is recorded for it

### Requirement: Pipeline steps are visible inside the request trace

Each step of the agent pipeline SHALL appear as its own timed unit within the trace of the request
that ran it, identified by the step's name, so that the duration of a run is attributable to a
specific step. Each model call SHALL appear as a timed unit nested within the step that issued it,
including repeated calls caused by output-repair retries, so that a retry is visible as additional
calls rather than as an unexplained slow step.

#### Scenario: Each step is separately timed

- **WHEN** a run executes the pipeline
- **THEN** every pipeline step appears in the trace as a named unit with its own duration, nested
  under the request that invoked it

#### Scenario: A repaired call is visible as more calls

- **WHEN** a step's structured output fails validation and is re-prompted
- **THEN** the trace shows each attempt as a separate model call under that step, and the step
  records how many attempts it took

#### Scenario: Streaming does not hide the work

- **WHEN** a step streams its output to the caller
- **THEN** its unit spans the whole of the step's work rather than ending when streaming begins

### Requirement: Database operations are visible inside the request trace

Every operation the API performs against persistent storage SHALL appear in the trace as a timed
unit identifying the storage system, the collection, and the operation, so that a slow request can
be attributed to storage rather than inferred. Operations that reserve or record usage SHALL be
included.

#### Scenario: A storage operation is timed

- **WHEN** a request reads or writes stored data
- **THEN** the trace contains a unit naming the storage system, the collection, and the operation,
  with its duration

#### Scenario: The metering operation is visible

- **WHEN** a run reserves quota before performing billable work
- **THEN** that reservation appears as its own timed unit in the trace

#### Scenario: A failed operation is still timed

- **WHEN** a storage operation raises an error
- **THEN** its unit is recorded as failed with its duration, and the error propagates unchanged to
  the caller

### Requirement: Cost and throughput are recorded as queryable attributes

Model-call units SHALL carry the model identifier and the call's token counts, separated by billing
disposition — tokens billed at full input price, output tokens, tokens served from cache, and
tokens written to cache. Storage units SHALL carry the collection and operation. These attributes
SHALL be recorded in a form that supports aggregation across runs without reading individual traces.

#### Scenario: Token usage is attached to the call that incurred it

- **WHEN** a model call completes
- **THEN** its unit carries the model identifier and the four token counts by billing disposition

#### Scenario: Spend is attributable without opening a trace

- **WHEN** token usage is summed by model over a period
- **THEN** the total is derived from the recorded attributes, with no need to inspect individual
  traces

#### Scenario: A retry storm is visible as cost

- **WHEN** repeated repair attempts re-issue a step's model call
- **THEN** the additional token counts appear as additional units, so the cost of the retries is
  measurable

### Requirement: Personal data never leaves the runtime through instrumentation

Instrumentation SHALL NOT transmit resume text, job descriptions, interview answers, cover letter
bodies, names, or email addresses. Request and response payloads SHALL NOT be attached to reports
or traces. Attribute values SHALL be constrained in type and length so that free text cannot be
recorded as an attribute. The only account identifier transmitted SHALL be the opaque account id.

#### Scenario: Payloads are never attached

- **WHEN** a failure occurs while handling a request that carried a resume or an interview answer
- **THEN** the report contains the route, status, and stack trace, and contains no part of the
  request or response payload

#### Scenario: Free text cannot become an attribute

- **WHEN** instrumentation is given a long text value as an attribute
- **THEN** the value is rejected or truncated before it is recorded, so a document cannot be
  transmitted as an attribute

#### Scenario: Known personal fields are scrubbed regardless of origin

- **WHEN** an outgoing report contains a field named as personal data anywhere in its structure
- **THEN** the value is removed before the report is sent

#### Scenario: The account is identified without identifying the person

- **WHEN** a report is attributed to an account
- **THEN** it carries the opaque account id and carries neither an email address nor a name

### Requirement: Every report is attributed to an environment and a release

Every report and trace SHALL carry a deployment environment and, where the artifact was built by
continuous deployment, the release it came from. Production deployments SHALL be recorded under a
distinct production environment; all other deployments, including ephemeral preview deployments,
SHALL be recorded under a non-production environment. Where no environment is configured, the
non-production environment SHALL be assumed.

#### Scenario: Production and preview are separable

- **WHEN** reports arrive from a production deployment and from a preview deployment
- **THEN** each is attributed to its own environment, and production data can be viewed without
  preview data in it

#### Scenario: A regression is attributable to a deploy

- **WHEN** a failure is reported from a deployed artifact
- **THEN** the report identifies the release the artifact was built from

#### Scenario: An undeclared environment is not production

- **WHEN** a surface reports with no environment configured
- **THEN** it is attributed to the non-production environment

#### Scenario: Browser stack traces are readable

- **WHEN** a failure is reported from the deployed browser application
- **THEN** its stack trace resolves to the original source rather than to minified output
