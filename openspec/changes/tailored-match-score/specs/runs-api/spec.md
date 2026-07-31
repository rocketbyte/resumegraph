## MODIFIED Requirements

### Requirement: Answers endpoint streams the writer output

`apps/api` SHALL expose `POST /runs/:id/answers` that validates a `SubmitAnswersRequest`, loads
the owner's run, runs the `write` segment with the answers, persists the resulting
`TailoredResume`, and streams the writer output to the client as a sequence of incremental
events followed by a terminal result event.

After the result event, the endpoint SHALL emit an **additional event carrying the run's
post-tailoring match score**, so a client watching the stream can show the finished score without a
further request. That event SHALL be additive: the incremental, result and error events SHALL keep
their existing names and payloads, and a client that does not recognize the new event SHALL be
unaffected by it.

The score SHALL be derived, not requested from a model, and emitting it SHALL NOT make an LLM call.

#### Scenario: Writer output is streamed then finalized

- **WHEN** `POST /runs/:id/answers` is called with valid answers
- **THEN** the client receives incremental streamed events and then a terminal event carrying
  the `TailoredResume`, and the run record is updated with the result and a `done` status

#### Scenario: Answers for an unknown or foreign run are refused

- **WHEN** `POST /runs/:id/answers` targets a `run_id` that does not belong to the caller
- **THEN** the request is refused and no LLM call is made

#### Scenario: The finished score arrives on the stream

- **WHEN** the writer completes and the result event has been sent
- **THEN** a further event carries the run's post-tailoring match score

#### Scenario: The added event costs no model call

- **WHEN** the post-tailoring score is emitted
- **THEN** it is derived from the run's own data and no additional LLM request is made

#### Scenario: An older client is unaffected

- **WHEN** a client that recognizes only the incremental, result and error events reads the stream
- **THEN** it completes the run exactly as before, ignoring the added event

#### Scenario: A failed write emits no score

- **WHEN** the writer fails and the error event is sent
- **THEN** no post-tailoring score is emitted, because there is no tailored resume to score

### Requirement: Owner-scoped access to runs

Every run operation SHALL be scoped to the authenticated owner, so a caller SHALL only read or
mutate runs owned by that caller. `GET /runs/:id` SHALL return the run status and result to its
owner and SHALL NOT return a run owned by another user. In addition, `GET /runs` SHALL return a
list of the caller's own runs as **summaries only** — `{ id, created_at, target_role?,
match_score?, status }` — ordered most recent first, and the `RunStore` SHALL expose a
`listByOwner` operation backing it. The list SHALL NOT include resume text or interview answers,
and SHALL NOT include runs owned by another user.

Both `GET /runs/:id` and `GET /runs` SHALL additionally carry the **post-tailoring match score** for
a run that has finished, as an optional field alongside the existing pre-tailoring score. The field
SHALL be absent for a run that has not produced a tailored resume, and SHALL NOT replace or overwrite
the pre-tailoring score.

The post-tailoring score SHALL be **derived when the run is read** rather than stored on the run
record, so that a run completed before this capability existed carries the score without any
migration, and so that the score can never disagree with the run data it summarizes.

#### Scenario: A user cannot read another user's run

- **WHEN** `GET /runs/:id` requests a run owned by a different user
- **THEN** the API does not return that run

#### Scenario: Owner sees only their own runs in the list

- **WHEN** an authenticated user calls `GET /runs`
- **THEN** the response contains only that caller's runs, as summaries, newest first

#### Scenario: The list never leaks resume text

- **WHEN** `GET /runs` returns run summaries
- **THEN** no resume text or interview answers appear in the response

#### Scenario: A finished run reports both scores

- **WHEN** `GET /runs/:id` returns a run that has a tailored resume
- **THEN** the response carries both the pre-tailoring score and the post-tailoring score

#### Scenario: An unfinished run reports only the original score

- **WHEN** `GET /runs/:id` returns a run that has not produced a tailored resume
- **THEN** the post-tailoring score is absent and the pre-tailoring score is unchanged

#### Scenario: A run completed before the capability existed is still scored

- **WHEN** `GET /runs/:id` returns a run finished before post-tailoring scoring existed
- **THEN** the post-tailoring score is present, derived from that run's stored data

#### Scenario: Listing a finished run shows its post-tailoring score

- **WHEN** `GET /runs` includes a finished run
- **THEN** that summary carries the post-tailoring score in addition to the pre-tailoring one

#### Scenario: Reading a run stores nothing

- **WHEN** the post-tailoring score is derived to answer a read
- **THEN** the run record is not modified
