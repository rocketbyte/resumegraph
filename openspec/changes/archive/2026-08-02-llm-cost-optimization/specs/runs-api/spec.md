## MODIFIED Requirements

### Requirement: LlmPort implemented by an Anthropic adapter

`apps/api` SHALL provide an `LlmPort` adapter backed by the Anthropic SDK that returns output
validated against the caller's schema, throws a validation error on non-conforming output,
reports token usage, and forwards streamed text deltas to `onDelta` when streaming. The
Anthropic SDK SHALL appear only in this adapter — never in `libs/agents` or `libs/core`.

The validation error raised for non-conforming output SHALL carry the rejected value so the
caller's repair loop can re-prompt with it.

The adapter SHALL set an ephemeral prompt-cache breakpoint on the **last user content block**,
so that the cached prefix spans the tool schema, the system prompt, and the request body.
Placing the breakpoint on the system block instead would leave the cacheable prefix below the
model's minimum cacheable length and silently cache nothing. The adapter SHALL additionally
honor an `LlmMessage`'s `cacheBreakpoint` flag, marking that message's content so a
caller-declared stable prefix is reusable across runs. The adapter SHALL NOT request an
extended cache TTL; the default ephemeral lifetime is used, because the reuse this targets —
repair attempts within a single node — occurs within seconds, and resume text is personal data
that MUST NOT be held provider-side longer than the mechanism requires.

The adapter SHALL report the provider's cache-read and cache-creation token counts in the usage
it returns.

#### Scenario: Adapter is the only place importing the LLM SDK

- **WHEN** the sources are inspected
- **THEN** the Anthropic SDK is imported only by the adapter, and `libs/agents`/`libs/core` do
  not import it

#### Scenario: Cache breakpoint spans the whole request prefix

- **WHEN** the adapter issues a structured call
- **THEN** the cache breakpoint is set on the final user content block, not on the system block

#### Scenario: A declared stable boundary gets its own breakpoint

- **WHEN** a message carries `cacheBreakpoint`
- **THEN** that message's content is marked in addition to the final block, and the system
  block remains unmarked

#### Scenario: Repeat call within the cache lifetime reads the prefix

- **WHEN** a repair attempt re-issues a call whose prefix is byte-identical to the previous one
- **THEN** the returned usage reports a non-zero cache-read token count

#### Scenario: Rejected output travels with the validation error

- **WHEN** the model returns a value that fails the caller's schema
- **THEN** the raised validation error carries both the schema issues and the rejected value

### Requirement: Create-run endpoint runs analyze and returns the batched form

`POST /runs` SHALL accept a resume text and a job text, execute the `analyze` segment, persist
the resulting `job_spec` and `gap_report` server-side, and respond with the `run_id`, the
`match_score`, and the full list of gap `questions`.

Both the create-run and answers routes SHALL emit the per-node token usage reported by the
pipeline, attributed to the `run_id`, rather than discarding it. Without this the deployment
has no per-run cost signal at all. The emitted record MUST NOT contain resume text, answers,
or any other personal data — only the node name and token counts.

#### Scenario: Analyze result is returned as a batched form

- **WHEN** a valid resume and posting are submitted
- **THEN** the response carries `run_id`, `match_score`, and every gap question in one payload

#### Scenario: Per-node usage is emitted

- **WHEN** a run's analyze segment completes
- **THEN** the input, output, and cache token counts for each node are emitted with the
  `run_id` and carry no resume text or answer text
