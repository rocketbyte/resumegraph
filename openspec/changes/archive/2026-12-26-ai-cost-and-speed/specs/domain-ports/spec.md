## MODIFIED Requirements

### Requirement: LLM port abstracts the model provider

`libs/core` SHALL define an `LlmPort` interface whose primary method returns a value
validated against a caller-supplied Zod schema (structured output) given a list of messages
and options. The options MUST allow per-call model selection (routing between the writer and
analyst models), the effort, whether the model reasons before answering, an output-token limit and a
streaming mode. Errors raised for a rejected or incomplete answer SHALL carry the usage already
spent. No `libs/core` code and no graph logic may import an
LLM SDK directly — the SDK lives only in an adapter that implements `LlmPort`.

#### Scenario: Structured call is provider-agnostic

- **WHEN** a caller invokes `LlmPort.structured(schema, messages, { model })`
- **THEN** the return type is inferred from `schema` and the caller references no
  provider-specific type

#### Scenario: Model routing is a parameter, not a constant

- **WHEN** the writer node and an analyst node each call `LlmPort` with different `model`
  options
- **THEN** both resolve through the same port without the port hardcoding any model id

#### Scenario: Effort and reasoning are stated by the caller

- **WHEN** a step calls the port
- **THEN** it states the effort and whether the model reasons, in terms that name no provider
