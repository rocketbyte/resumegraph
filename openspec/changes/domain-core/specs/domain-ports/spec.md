## ADDED Requirements

### Requirement: LLM port abstracts the model provider

`libs/core` SHALL define an `LlmPort` interface whose primary method returns a value
validated against a caller-supplied Zod schema (structured output) given a list of messages
and options. The options MUST allow per-call model selection (routing between the writer and
analyst models) and a streaming mode. No `libs/core` code and no graph logic may import an
LLM SDK directly — the SDK lives only in an adapter that implements `LlmPort`.

#### Scenario: Structured call is provider-agnostic

- **WHEN** a caller invokes `LlmPort.structured(schema, messages, { model })`
- **THEN** the return type is inferred from `schema` and the caller references no
  provider-specific type

#### Scenario: Model routing is a parameter, not a constant

- **WHEN** the writer node and an analyst node each call `LlmPort` with different `model`
  options
- **THEN** both resolve through the same port without the port hardcoding any model id

### Requirement: Run store abstracts run persistence

`libs/core` SHALL define a `RunStore` interface to create, fetch, and update run records
keyed by `run_id`, holding the server-side state that carries between the two API calls
(resume text, job text, `JobSpec`, `GapReport`, and later the `TailoredResume`). The
interface MUST support owner scoping so a run is retrievable only by its owner.

#### Scenario: Run round-trips through the store, not the client

- **WHEN** a run is created via `RunStore.create` and later fetched via `RunStore.get`
- **THEN** the full state is recovered server-side without the resume text having been
  returned to or re-sent by the client

#### Scenario: Cross-owner fetch is refused

- **WHEN** `RunStore.get` is called with a `run_id` owned by a different user
- **THEN** it does not return that run's data

### Requirement: Resume file store abstracts blob storage

`libs/core` SHALL define a `ResumeFileStore` interface to put, get, and delete original
uploaded resumes and rendered artifacts. Rendered-artifact entries MUST support a
time-to-live so temporary outputs expire.

#### Scenario: Rendered artifact carries a TTL

- **WHEN** a rendered artifact is stored with a TTL
- **THEN** the interface records an expiry after which the artifact is eligible for deletion

### Requirement: Usage meter gates billable work

`libs/core` SHALL define a `UsageMeter` interface exposing reserve, commit, and release
semantics so a run can be counted against a plan limit in the same transaction that creates
it. The interface MUST make it possible to refuse a run when the plan limit is exceeded.

#### Scenario: Over-limit reservation is refused

- **WHEN** `UsageMeter.reserve(userId)` is called and the user is at their plan limit
- **THEN** the reservation is refused so no billable LLM call proceeds

#### Scenario: Released reservation does not consume quota

- **WHEN** a reservation is made and then released (e.g. the run failed before an LLM call)
- **THEN** the user's consumed quota is unchanged

### Requirement: Determinism seams for time and identity

`libs/core` SHALL define `Clock` and `IdGenerator` interfaces so use-cases obtain the
current time and new identifiers through injectable seams rather than global calls.

#### Scenario: Tests inject deterministic time and ids

- **WHEN** a use-case is exercised with fake `Clock` and `IdGenerator` implementations
- **THEN** its output is reproducible across runs
