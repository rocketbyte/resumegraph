## ADDED Requirements

### Requirement: A step asks only for output the product uses

The output a step requests SHALL be limited to fields that a screen, a route, a later step or a
quality measure needs. A field kept only because it improves the step's own accuracy SHALL have that
improvement recorded by the benchmark. Runs stored with fields no longer requested SHALL still open.

#### Scenario: A run stored before the change

- **WHEN** a run whose gap report holds a verdict and quoted proof is opened
- **THEN** it opens as before

#### Scenario: Roles are already known

- **WHEN** a tailoring is analyzed for an account whose career profile supplies the roles
- **THEN** the gap analysis is not asked to list the resume's roles

### Requirement: Output schemas do not vary between calls

A step's output schema SHALL be identical for every call that uses the same variant of the step.
Anything that depends on the request, such as a count, SHALL be stated in the message.

#### Scenario: Translating different amounts of text

- **WHEN** two translations send different numbers of strings
- **THEN** both use the same output schema, and each result is still checked to have the right number

## MODIFIED Requirements

### Requirement: Per-node model routing is injected

The pipeline SHALL select the model, effort, reasoning setting and output limit **per step**
through injected configuration (`ai-step-config`), passed through to the `LlmPort` on each call.
`libs/agents` MUST NOT import an LLM SDK, and concrete model ids MUST appear only in the
configuration file, never in a node or in graph logic.

Whether a call spends reasoning tokens SHALL be set explicitly by the adapter on every call,
never left to a model's default, so that changing a model cannot add a reasoning cost nobody chose.

The pipeline SHALL likewise obtain observability through an **injected `Tracer`**, defaulting to
the no-op implementation, and MUST NOT import an observability SDK. Each node SHALL report its own
execution as a named unit of work carrying the node's name, the model it ran on, and the
number of structured-output attempts it took — never the resume, the posting, or an answer.

#### Scenario: Writer and analysts can use different models

- **WHEN** the configuration names different models for `writer` and `gap_analyst`
- **THEN** each step's calls use the model configured for that step

#### Scenario: Reasoning is never a model default

- **WHEN** any node calls the model
- **THEN** the request states whether reasoning is on, whatever the model's default is

#### Scenario: Graph logic is provider-agnostic

- **WHEN** the `libs/agents` source is inspected
- **THEN** it imports the `LlmPort` and `Tracer` from `@resumegraph/core` and imports neither an LLM
  provider SDK nor an observability SDK

#### Scenario: Each node reports itself

- **WHEN** the pipeline runs with a tracer injected
- **THEN** each node reports a unit of work named for that node, carrying its model and its
  attempt count

#### Scenario: The pipeline runs unchanged without a tracer

- **WHEN** the pipeline runs with no tracer supplied
- **THEN** it produces the same results, and no observability code path is exercised

### Requirement: Structured-output validation with bounded repair

Every node's LLM output SHALL be validated against its Zod schema. The provider SHALL be asked to
constrain its response to the schema where it supports that, so a malformed shape is prevented
rather than repaired. On a validation failure the node SHALL re-prompt with the error and with the
response the model actually produced, bounded by a repair cap, and SHALL fail with a typed error
rather than looping when the cap is reached. Errors that are not validation failures SHALL
propagate unchanged rather than consuming repair attempts.

When a step names a fallback model, the last attempt the cap allows SHALL run on it, so an answer the
step's own model could not get right is corrected by a stronger one. A fallback SHALL NOT raise the
number of attempts.

A response stopped at the output-token cap SHALL fail with a typed incomplete-output error and SHALL
NOT be repaired, because a retry at the same cap pays again for the same outcome. A response the
provider **refused** SHALL NOT be sent to the same model again. It SHALL be tried once on the step's
fallback model when there is one, and otherwise SHALL fail with the same typed error. A response the
provider reports as not matching the schema SHALL be discarded and SHALL count as a rejected attempt.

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

#### Scenario: The last attempt uses the stronger model

- **WHEN** a step with a fallback has its first two answers rejected
- **THEN** the third and last attempt runs on the fallback model

#### Scenario: A refusal is not repeated on the same model

- **WHEN** the step's model refuses a request and a fallback is configured
- **THEN** the request is sent once to the fallback model, and a second refusal fails the step

### Requirement: Streamed writer output

The `write` and `coverLetter` segments SHALL stream the text of the model's answer **as it is
generated**, so a caller can show the document while it is written; the `analyze` segment MAY resolve
without streaming. When an answer is rejected and another attempt begins, the segment SHALL say so
before any text of the new attempt, so a caller can discard the earlier draft. Only the validated
result SHALL be treated as the document.

#### Scenario: Write exposes a stream

- **WHEN** `write(...)` is invoked in streaming mode
- **THEN** the caller receives incremental output before the final `TailoredResume` resolves

#### Scenario: A second attempt replaces the first

- **WHEN** a streamed answer is rejected and the step tries again
- **THEN** the caller is told to restart before it receives the new attempt's text

### Requirement: Per-run token and cost attribution

The pipeline SHALL report token usage per node so a caller can attribute per-run cost. Where
the provider reports cached-prefix token counts, those SHALL be reported alongside the
uncached input count rather than folded into it, so a caller can tell a cache hit from a miss.

The usage reported for a step SHALL be the **sum of all its attempts**, including rejected ones, with
the number of attempts, the models used and the time taken. A step that fails SHALL report what it
spent before failing. Every route that runs a step SHALL record its usage.

#### Scenario: Usage is reported for each call

- **WHEN** a run completes
- **THEN** the pipeline exposes input/output token counts for each of the three nodes

#### Scenario: Cache activity is distinguishable

- **WHEN** a node's call reads a cached prefix
- **THEN** the reported usage separates cache-read tokens from full-price input tokens

#### Scenario: A rejected attempt is counted

- **WHEN** a step's first answer is rejected and its second accepted
- **THEN** the reported tokens are those of both attempts

#### Scenario: A failed step reports its spend

- **WHEN** a step fails after one or more model calls
- **THEN** the tokens of those calls are recorded

#### Scenario: Importing a resume is recorded

- **WHEN** a resume is imported
- **THEN** the usage of its model call is recorded like any other step's

### Requirement: Prompt assembly carries no duplicated context

The prompt builders SHALL NOT send the same information to a node twice. In particular the
`writer` prompt SHALL project the gap report to the fields the writer needs — the requirement
identifier and its evidence level — and SHALL omit any quoted proof (verbatim text already
present in the full resume the writer receives) and `question` (already carried verbatim in
the candidate-answers block). An instruction SHALL NOT be stated twice across a step's prompt, its
resume rules and its schema descriptions.

Structured payloads embedded in prompts SHALL be rendered in a compact form, without indentation or
repeated field names.

Prompts SHALL be ordered **stable content first**: the candidate's resume — the one large
block reused across many postings — precedes posting- and answer-specific content, and the
message carrying it declares a `cacheBreakpoint`. Prompt caching is a prefix match, so a
prompt that leads with volatile content has no reusable prefix regardless of where the
breakpoint is placed.

The projection is a prompt-assembly concern only: the `GapReport` returned by the `analyze`
segment SHALL keep every field the product reads.

#### Scenario: Writer prompt omits proof and questions

- **WHEN** the writer prompt is assembled from a gap report whose matches carry
  `resume_proof` and `question` values
- **THEN** neither the `resume_proof` nor the `question` text appears in the assembled prompt,
  and each requirement's `evidence` level does

#### Scenario: Answers still reach the writer in full

- **WHEN** the writer prompt is assembled with candidate answers
- **THEN** each answer appears with its requirement id and the question it answers

#### Scenario: Embedded JSON is compact

- **WHEN** a prompt embeds a `JobSpec` or a projected gap report
- **THEN** the embedded form contains no indentation and does not repeat field names per requirement

#### Scenario: The resume leads and declares the cache boundary

- **WHEN** the `gap_analyst` or `writer` prompt is assembled
- **THEN** the resume is rendered before the posting-specific content, and the message
  carrying it declares a cache breakpoint

#### Scenario: Analyze output is not projected

- **WHEN** `analyze(resume, job)` returns a `GapReport`
- **THEN** that report retains the evidence level and `question` on every match
