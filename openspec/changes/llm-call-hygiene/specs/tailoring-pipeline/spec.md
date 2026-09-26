# tailoring-pipeline — Delta

## MODIFIED Requirements

### Requirement: Structured-output validation with bounded repair

Every node's LLM output SHALL be validated against its Zod schema. The provider SHALL be asked to
constrain its response to the schema where it supports that, so a malformed shape is prevented
rather than repaired. On a validation failure the node SHALL re-prompt with the error and with the
response the model actually produced, bounded by a repair cap, and SHALL fail with a typed error
rather than looping when the cap is reached. Errors that are not validation failures SHALL
propagate unchanged rather than consuming repair attempts.

A response the provider reports as **incomplete** — stopped at the output-token cap, or refused —
SHALL fail with a typed incomplete-output error and SHALL NOT be repaired, because a retry at the
same cap or of the same refusal pays again for the same outcome.

The number of attempts a call consumed SHALL be **reported back to the node**, so that repair
activity is attributable per node rather than reconstructible only by reading logs. A repair
attempt is a full-price model call, and it SHALL be observable as one.

#### Scenario: Invalid output is repaired

- **WHEN** a node's output fails schema validation and the repair cap is not reached
- **THEN** the node re-prompts with the validation error and the corrected output is accepted

#### Scenario: The repair shows the rejected response

- **WHEN** a response fails schema validation
- **THEN** the validation error carries the value the model produced, not an empty placeholder

#### Scenario: Repair is bounded

- **WHEN** output keeps failing validation up to the repair cap
- **THEN** the pipeline fails with a typed validation-exhausted error rather than retrying further

#### Scenario: Attempt count is reported

- **WHEN** a node's call succeeds after one or more repairs
- **THEN** the node receives the number of attempts the call consumed

#### Scenario: Non-validation errors are not repaired

- **WHEN** a call fails for a reason other than schema validation
- **THEN** the error propagates without consuming a repair attempt

#### Scenario: A truncated response is not repaired

- **WHEN** the provider reports that a response stopped at the output-token cap
- **THEN** the call fails with a typed incomplete-output error and no repair attempt is made

### Requirement: Per-node model routing is injected

The pipeline SHALL select the model per node through injected configuration rather than
hardcoded ids — a writer tier (quality-sensitive rewrite) and an analyst tier (structured
extraction) — passed through to the `LlmPort` on each call. `libs/agents` MUST NOT import an
LLM SDK or embed concrete model ids in graph logic.

Whether a call spends reasoning tokens SHALL be set explicitly by the adapter on every call,
never left to a model's default, so that changing a tier cannot add a reasoning cost nobody chose.

The pipeline SHALL likewise obtain observability through an **injected `Tracer`**, defaulting to
the no-op implementation, and MUST NOT import an observability SDK. Each node SHALL report its own
execution as a named unit of work carrying the node's name, the model tier it resolved, and the
number of structured-output attempts it took — never the resume, the posting, or an answer.

#### Scenario: Writer and analysts can use different models

- **WHEN** the pipeline is configured with distinct writer and analyst model tiers
- **THEN** `writer` calls resolve to the writer tier and the analyst nodes to the analyst tier

#### Scenario: Reasoning is never a model default

- **WHEN** any node calls the model
- **THEN** the request states whether reasoning is on, whatever the tier's default is

#### Scenario: Graph logic is provider-agnostic

- **WHEN** the `libs/agents` source is inspected
- **THEN** it imports the `LlmPort` and `Tracer` from `@cvgs/core` and imports neither an LLM
  provider SDK nor an observability SDK

#### Scenario: Each node reports itself

- **WHEN** the pipeline runs with a tracer injected
- **THEN** each node reports a unit of work named for that node, carrying its model tier and its
  attempt count

#### Scenario: The pipeline runs unchanged without a tracer

- **WHEN** the pipeline runs with no tracer supplied
- **THEN** it produces the same results, and no observability code path is exercised
