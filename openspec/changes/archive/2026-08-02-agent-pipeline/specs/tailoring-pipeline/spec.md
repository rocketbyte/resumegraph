## ADDED Requirements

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
verbatim. The single shared `GUIDE` constant from `@cvgs/core` SHALL be injected into every
node's system prompt.

#### Scenario: Gap analyst asks one question per weak requirement

- **WHEN** `gap_analyst` scores a requirement as `partial` or `none`
- **THEN** that requirement's `Match` carries exactly one non-empty `question`

#### Scenario: Strong evidence carries no question

- **WHEN** `gap_analyst` scores a requirement as `strong`
- **THEN** that requirement's `Match` has an empty `question`

#### Scenario: Guide is injected everywhere from one source

- **WHEN** any node builds its system prompt
- **THEN** it includes the `GUIDE` text imported from `@cvgs/core`, with no duplicated copy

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

#### Scenario: Writer and analysts can use different models

- **WHEN** the pipeline is configured with distinct writer and analyst model tiers
- **THEN** `writer` calls resolve to the writer tier and the analyst nodes to the analyst tier

#### Scenario: Graph logic is provider-agnostic

- **WHEN** the `libs/agents` source is inspected
- **THEN** it imports the `LlmPort` from `@cvgs/core` and no LLM provider SDK

### Requirement: Structured-output validation with bounded repair

When a node's LLM output fails schema validation, the node SHALL attempt a bounded number of
repair retries (re-prompting with the validation error) before failing with a typed pipeline
error. It MUST NOT retry unboundedly.

#### Scenario: Invalid output is repaired within the cap

- **WHEN** a node receives output that fails validation and a retry produces valid output
  within the attempt cap
- **THEN** the node returns the valid result

#### Scenario: Exhausted repair fails typed, not looping

- **WHEN** validation keeps failing past the attempt cap
- **THEN** the node raises a typed pipeline error and makes no further LLM calls

### Requirement: Streamed writer output

The `write` segment SHALL stream the writer's output so a caller can relay progress during
the 60–120s rewrite; the `analyze` segment MAY resolve without streaming.

#### Scenario: Write exposes a stream

- **WHEN** `write(...)` is invoked in streaming mode
- **THEN** the caller receives incremental output before the final `TailoredResume` resolves

### Requirement: Per-run token and cost attribution

The pipeline SHALL report token usage per node so a caller can attribute per-run cost.

#### Scenario: Usage is reported for each call

- **WHEN** a run completes
- **THEN** the pipeline exposes input/output token counts for each of the three nodes

### Requirement: Behavioral parity smoke test

`libs/agents` SHALL include a smoke test that runs the pipeline against the reference
prototype's sample resume and posting and asserts the grounding invariants — no invented
employer, title, date, degree, or metric, and `still_missing` populated when a `must_have`
is unprovable.

#### Scenario: Smoke test guards grounding invariants

- **WHEN** the smoke test runs the pipeline on the sample inputs
- **THEN** it asserts the output contains no fabricated employer/title/date/degree/metric and
  reports unprovable must-haves in `still_missing`
