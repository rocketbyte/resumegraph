## MODIFIED Requirements

### Requirement: LlmPort implemented by an Anthropic adapter

`apps/api` SHALL provide an `LlmPort` adapter backed by the Anthropic SDK that returns output
validated against the caller's schema, throws a validation error on non-conforming output,
reports token usage, and forwards streamed text deltas to `onDelta` when streaming. The
Anthropic SDK SHALL appear only in this adapter — never in `libs/agents` or `libs/core`.

The validation error raised for non-conforming output SHALL carry the rejected value so the
caller's repair loop can re-prompt with it.

The adapter SHALL set an ephemeral prompt-cache breakpoint on the **system block**, so that the
system prompt and the output schema — identical for every user of a node — form one cache entry
shared across candidates. It SHALL set no other breakpoint of its own. It SHALL honor an
`LlmMessage`'s `cacheBreakpoint` flag, marking that message's content; a step declares one only where
the benchmark shows that later reads repay the extra cost of the write. The adapter SHALL NOT request an extended
cache TTL; the default ephemeral lifetime is used, because resume text is personal data that
MUST NOT be held provider-side longer than the mechanism requires.

When streaming, the adapter SHALL use the provider's streaming response and forward text as it
arrives, and SHALL validate the complete response exactly as it does without streaming. It SHALL send
the effort and reasoning setting it is given on every call.

The adapter SHALL report the provider's cache-read and cache-creation token counts in the usage
it returns.

#### Scenario: Adapter is the only place importing the LLM SDK

- **WHEN** the sources are inspected
- **THEN** the Anthropic SDK is imported only by the adapter, and `libs/agents`/`libs/core` do
  not import it

#### Scenario: The shared prefix is cached for every user

- **WHEN** the adapter issues a structured call
- **THEN** the system block carries a cache breakpoint

#### Scenario: A declared stable boundary gets its own breakpoint

- **WHEN** a message carries `cacheBreakpoint`
- **THEN** that message's content is marked in addition to the system block

#### Scenario: A different candidate reads the shared prefix

- **WHEN** two calls on the same node and model, for different candidates, are made within the
  cache lifetime
- **THEN** the second call's usage reports cache-read tokens covering the system prompt and schema

#### Scenario: Repeat call within the cache lifetime reads the prefix

- **WHEN** a repair attempt re-issues a call whose prefix is byte-identical to the previous one
- **THEN** the returned usage reports a non-zero cache-read token count

#### Scenario: Rejected output travels with the validation error

- **WHEN** the model returns a value that fails the caller's schema
- **THEN** the raised validation error carries both the schema issues and the rejected value

#### Scenario: Text is forwarded as it is generated

- **WHEN** a step streams
- **THEN** the caller receives parts of the answer before the provider has finished it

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

The incremental events SHALL carry the writer's answer as it is generated. When the writer starts
another attempt, the endpoint SHALL emit a `restart` event before the new attempt's text, and the
cover-letter endpoints SHALL do the same. A client that ignores it SHALL still receive the same final
result.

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

#### Scenario: A rejected draft is restarted

- **WHEN** the writer's first answer fails its checks and a second attempt begins
- **THEN** a `restart` event is sent before the second attempt's text
