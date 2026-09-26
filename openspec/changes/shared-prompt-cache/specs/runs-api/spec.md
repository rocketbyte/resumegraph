# runs-api — Delta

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
shared across candidates. It SHALL also set a breakpoint on the **last user content block**, so
that a repair re-sending the same request reads the whole prefix. The adapter SHALL additionally
honor an `LlmMessage`'s `cacheBreakpoint` flag, marking that message's content so a
caller-declared stable prefix is reusable across runs. The adapter SHALL NOT request an extended
cache TTL; the default ephemeral lifetime is used, because resume text is personal data that
MUST NOT be held provider-side longer than the mechanism requires.

The adapter SHALL report the provider's cache-read and cache-creation token counts in the usage
it returns.

#### Scenario: Adapter is the only place importing the LLM SDK

- **WHEN** the sources are inspected
- **THEN** the Anthropic SDK is imported only by the adapter, and `libs/agents`/`libs/core` do
  not import it

#### Scenario: The shared prefix is cached for every user

- **WHEN** the adapter issues a structured call
- **THEN** the system block carries a cache breakpoint, and so does the final user content block

#### Scenario: A declared stable boundary gets its own breakpoint

- **WHEN** a message carries `cacheBreakpoint`
- **THEN** that message's content is marked in addition to the system block and the final block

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
