# tailoring-pipeline Specification

## Purpose

TBD - created by archiving change agent-pipeline. Update Purpose after archive.

## Requirements

### Requirement: Fixed three-node pipeline

`libs/agents` SHALL implement a fixed LangGraph.js graph with exactly three LLM-backed
nodes — `job_analyst`, then `gap_analyst`, then `writer` — executed in that order for every
run, with no open-ended planning loop and no dynamic node selection. A completed run SHALL
make exactly three LLM calls.

#### Scenario: Nodes run in the fixed order

- **WHEN** a full run is executed for a resume and posting (with answers supplied)
- **THEN** `job_analyst` runs, then `gap_analyst`, then `writer`, and no other LLM node runs

#### Scenario: Call count is deterministic and priceable

- **WHEN** a completed run finishes
- **THEN** exactly three LLM calls were made (one per node)

### Requirement: Two callable segments split at the interview seam

`libs/agents` SHALL expose the graph as two segments: `analyze(resume, job)` returning
`{ job_spec, gap_report }` (the `job_analyst` and `gap_analyst` nodes), and
`write({ job_spec, gap_report, answers, resume })` returning a `TailoredResume` (the
`writer` node). The library MUST NOT use `interrupt()` or a durable checkpointer; the pause
for human answers happens between these two calls, owned by the caller.

#### Scenario: Analyze produces spec and gaps without writing

- **WHEN** `analyze(resume, job)` is called
- **THEN** it returns a valid `JobSpec` and `GapReport` and does not invoke the `writer`

#### Scenario: Write consumes answers and produces a tailored resume

- **WHEN** `write({ job_spec, gap_report, answers, resume })` is called with the batched answers
- **THEN** it returns a valid `TailoredResume`

#### Scenario: No checkpointer is required to bridge the two calls

- **WHEN** `analyze` output is passed into a later `write` call
- **THEN** the pipeline completes without any LangGraph checkpointer or `interrupt()`

### Requirement: Typed contracts validated at every node boundary

Each node SHALL request structured output validated against the corresponding `libs/core`
schema — `JobSpec` for `job_analyst`, `GapReport` for `gap_analyst`, `TailoredResume` for
`writer` — and SHALL return a value that conforms to that schema.

#### Scenario: Node output conforms to its schema

- **WHEN** `job_analyst` completes
- **THEN** its output parses successfully against `JobSpecSchema`

### Requirement: Faithful agent behavior ported from the prototype

The node prompts SHALL preserve the reference prototype's behavior: `job_analyst` splits
compound requirements and marks `must_have` only when absence would reject the resume;
`gap_analyst` is strict (evidence `strong` requires explicit resume proof, not an adjacent
skill), drafts exactly one question per weak requirement, and never assumes the candidate
lacks experience; `writer` covers every groundable `must_have` using the posting's keywords
verbatim. The single shared `GUIDE` constant from `@resumegraph/core` SHALL be injected into every
node's system prompt.

Fidelity SHALL extend to the **field-level guidance** the prototype carried on its structured
output: the per-field descriptions on the LLM-facing schemas are part of the ported prompt
surface, not incidental documentation.

#### Scenario: Gap analyst asks one question per weak requirement

- **WHEN** `gap_analyst` scores a requirement as `partial` or `none`
- **THEN** that requirement's `Match` carries exactly one non-empty `question`

#### Scenario: Strong evidence carries no question

- **WHEN** `gap_analyst` scores a requirement as `strong`
- **THEN** that requirement's `Match` has an empty `question`

#### Scenario: Guide is injected everywhere from one source

- **WHEN** any node builds its system prompt
- **THEN** it includes the `GUIDE` text imported from `@resumegraph/core`, with no duplicated copy

### Requirement: Never invent experience

The `writer` SHALL ground every statement only in the source resume or the candidate's
answers. Any requirement that cannot be honestly grounded SHALL be reported in
`still_missing` and MUST NOT appear as fabricated content in `resume_object`. The pipeline
MUST NOT invent an employer, title, date, degree, or metric.

#### Scenario: Ungroundable requirement goes to still_missing

- **WHEN** a `must_have` requirement has no support in the resume and no answer covering it
- **THEN** it appears in `still_missing` and no fabricated experience for it appears in
  `resume_object`

#### Scenario: Answered gap is worked into the real role

- **WHEN** the candidate's answer supplies real experience for a weak requirement
- **THEN** the `writer` incorporates it into the appropriate existing experience entry and
  records it in `changes`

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
- **THEN** it imports the `LlmPort` and `Tracer` from `@resumegraph/core` and imports neither an LLM
  provider SDK nor an observability SDK

#### Scenario: Each node reports itself

- **WHEN** the pipeline runs with a tracer injected
- **THEN** each node reports a unit of work named for that node, carrying its model tier and its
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

### Requirement: Streamed writer output

The `write` segment SHALL stream the writer's output so a caller can relay progress during
the 60–120s rewrite; the `analyze` segment MAY resolve without streaming.

#### Scenario: Write exposes a stream

- **WHEN** `write(...)` is invoked in streaming mode
- **THEN** the caller receives incremental output before the final `TailoredResume` resolves

### Requirement: Per-run token and cost attribution

The pipeline SHALL report token usage per node so a caller can attribute per-run cost. Where
the provider reports cached-prefix token counts, those SHALL be reported alongside the
uncached input count rather than folded into it, so a caller can tell a cache hit from a miss.

#### Scenario: Usage is reported for each call

- **WHEN** a run completes
- **THEN** the pipeline exposes input/output token counts for each of the three nodes

#### Scenario: Cache activity is distinguishable

- **WHEN** a node's call reads a cached prefix
- **THEN** the reported usage separates cache-read tokens from full-price input tokens

### Requirement: Behavioral parity smoke test

`libs/agents` SHALL include a smoke test that runs the pipeline against the reference
prototype's sample resume and posting and asserts the grounding invariants — no invented
employer, title, date, degree, or metric, and `still_missing` populated when a `must_have`
is unprovable.

#### Scenario: Smoke test guards grounding invariants

- **WHEN** the smoke test runs the pipeline on the sample inputs
- **THEN** it asserts the output contains no fabricated employer/title/date/degree/metric and
  reports unprovable must-haves in `still_missing`

### Requirement: Prompt assembly carries no duplicated context

The prompt builders SHALL NOT send the same information to a node twice. In particular the
`writer` prompt SHALL project the gap report to the fields the writer needs — the requirement
identifier and its evidence level — and SHALL omit `resume_proof` (verbatim text already
present in the full resume the writer receives) and `question` (already carried verbatim in
the candidate-answers block).

Structured payloads embedded in prompts SHALL be serialized without indentation.

Prompts SHALL be ordered **stable content first**: the candidate's resume — the one large
block reused across many postings — precedes posting- and answer-specific content, and the
message carrying it declares a `cacheBreakpoint`. Prompt caching is a prefix match, so a
prompt that leads with volatile content has no reusable prefix regardless of where the
breakpoint is placed.

The projection is a prompt-assembly concern only: the `GapReport` returned by the `analyze`
segment SHALL be unaffected.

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
- **THEN** the serialized form contains no indentation whitespace

#### Scenario: The resume leads and declares the cache boundary

- **WHEN** the `gap_analyst` or `writer` prompt is assembled
- **THEN** the resume is rendered before the posting-specific content, and the message
  carrying it declares a cache breakpoint

#### Scenario: Analyze output is not projected

- **WHEN** `analyze(resume, job)` returns a `GapReport`
- **THEN** that report retains `resume_proof` and `question` on every match
