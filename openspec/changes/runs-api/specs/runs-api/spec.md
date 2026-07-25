## ADDED Requirements

### Requirement: Create-run endpoint runs analyze and returns the batched form

`apps/api` SHALL expose `POST /runs` that validates a `CreateRunRequest` (resume text + job
text), runs the `analyze` segment, persists a run record keyed by `run_id`, and returns
`{ run_id, match_score, questions[] }` where `questions` is derived from the gap report via
`deriveQuestions`. All gap questions are returned together (the batched form).

#### Scenario: A run is created and returns questions

- **WHEN** `POST /runs` is called with a valid resume and job text
- **THEN** it responds with a `run_id`, the `match_score`, and the derived `questions`, and a
  run record is persisted

#### Scenario: Invalid request body is rejected at the boundary

- **WHEN** `POST /runs` is called with a body missing `resume_text`
- **THEN** it responds with a 4xx validation error and no run is created and no LLM call is made

### Requirement: Resume text and answers never round-trip through the client

The server SHALL hold resume text and interview answers only in the owner-scoped run record.
No response body SHALL contain the resume text, and the write step SHALL read the resume from
the stored run rather than from the client.

#### Scenario: Create response omits resume text

- **WHEN** `POST /runs` responds
- **THEN** the response body contains no resume text

#### Scenario: Answers submission does not carry the resume

- **WHEN** `POST /runs/:id/answers` is called
- **THEN** the request contains only answers (no resume text), and the server reads the resume
  from the stored run

### Requirement: Answers endpoint streams the writer output

`apps/api` SHALL expose `POST /runs/:id/answers` that validates a `SubmitAnswersRequest`, loads
the owner's run, runs the `write` segment with the answers, persists the resulting
`TailoredResume`, and streams the writer output to the client as a sequence of incremental
events followed by a terminal result event.

#### Scenario: Writer output is streamed then finalized

- **WHEN** `POST /runs/:id/answers` is called with valid answers
- **THEN** the client receives incremental streamed events and then a terminal event carrying
  the `TailoredResume`, and the run record is updated with the result and a `done` status

#### Scenario: Answers for an unknown or foreign run are refused

- **WHEN** `POST /runs/:id/answers` targets a `run_id` that does not belong to the caller
- **THEN** the request is refused and no LLM call is made

### Requirement: Owner-scoped access to runs

Every run operation SHALL resolve the caller's owner id through an injected owner resolver and
SHALL only read or mutate runs owned by that caller. `GET /runs/:id` SHALL return the run status
and latest result for the owner without exposing resume text.

#### Scenario: Cross-owner read is refused

- **WHEN** `GET /runs/:id` requests a run owned by a different user
- **THEN** it does not return that run's data

#### Scenario: Run view omits PII

- **WHEN** `GET /runs/:id` returns a run to its owner
- **THEN** the response includes status and result but no resume text

### Requirement: Metering gate is wired at the create-run call site

`POST /runs` SHALL call `UsageMeter.reserve` for the owner before any LLM call, proceed only on
a successful reservation, `commit` on success, and `release` when analyze fails before
completing. The reservation happens together with run creation so no run reaches an LLM call
without passing the meter.

#### Scenario: A refused reservation blocks the run

- **WHEN** the injected `UsageMeter.reserve` returns no reservation (over limit)
- **THEN** `POST /runs` responds with a quota error and makes no LLM call

#### Scenario: Failed analyze releases the reservation

- **WHEN** the analyze step throws after a reservation was made
- **THEN** the reservation is released so quota is not consumed

### Requirement: LlmPort implemented by an Anthropic adapter

`apps/api` SHALL provide an `LlmPort` adapter backed by the Anthropic SDK that returns output
validated against the caller's schema, throws a validation error on non-conforming output,
reports token usage, and forwards streamed text deltas to `onDelta` when streaming. The
Anthropic SDK SHALL appear only in this adapter — never in `libs/agents` or `libs/core`.

#### Scenario: Adapter is the only place importing the LLM SDK

- **WHEN** the sources are inspected
- **THEN** the Anthropic SDK is imported only by the adapter, and `libs/agents`/`libs/core` do
  not import it

### Requirement: RunStore implemented by a Firestore adapter

`apps/api` SHALL provide a `RunStore` adapter backed by Firestore that creates, fetches, and
updates run records keyed by `run_id`, enforcing owner scoping so a fetch or update for a run
owned by another user yields nothing.

#### Scenario: Run round-trips through Firestore, not the client

- **WHEN** a run is created and later fetched by its owner
- **THEN** the full server-side state is recovered from Firestore without the client having
  resent the resume text

### Requirement: Auth and metering seams have dev defaults

The owner resolver and the `UsageMeter` SHALL be injected seams with dev defaults (a dev owner
and an allow-all meter), so the flow runs offline while their call sites stay in place for the
real implementations — `auth-accounts` (#7) and `usage-metering-billing` (#8), which land
later — to replace without changing the routes.

#### Scenario: Flow runs with dev defaults offline

- **WHEN** the API runs with the dev owner resolver and allow-all meter and an injected fake
  `LlmPort` and in-memory `RunStore`
- **THEN** a full create-run then submit-answers flow completes without auth, Stripe, a real
  key, or the emulator
