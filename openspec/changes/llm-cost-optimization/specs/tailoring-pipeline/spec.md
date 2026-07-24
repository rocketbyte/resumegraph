## MODIFIED Requirements

### Requirement: Structured-output validation with bounded repair

When a node's LLM output fails schema validation, the node SHALL attempt a bounded number of
repair retries before failing with a typed pipeline error. It MUST NOT retry unboundedly.

A repair attempt SHALL re-prompt with **both** the rejected output and the validation issues,
so the model corrects a response it can see rather than regenerating blind. The rejected value
SHALL be carried on the validation error raised by the `LlmPort` for this purpose.

#### Scenario: Invalid output is repaired within the cap

- **WHEN** a node receives output that fails validation and a retry produces valid output
  within the attempt cap
- **THEN** the node returns the valid result

#### Scenario: Exhausted repair fails typed, not looping

- **WHEN** validation keeps failing past the attempt cap
- **THEN** the node raises a typed pipeline error and makes no further LLM calls

#### Scenario: The repair prompt shows the model what it got wrong

- **WHEN** a repair attempt is issued after a validation failure
- **THEN** the conversation sent to the model contains the rejected output as an assistant
  turn followed by the validation issues

### Requirement: Faithful agent behavior ported from the prototype

The node prompts SHALL preserve the reference prototype's behavior: `job_analyst` splits
compound requirements and marks `must_have` only when absence would reject the resume;
`gap_analyst` is strict (evidence `strong` requires explicit resume proof, not an adjacent
skill), drafts exactly one question per weak requirement, and never assumes the candidate
lacks experience; `writer` covers every groundable `must_have` using the posting's keywords
verbatim. The single shared `GUIDE` constant from `@cvgs/core` SHALL be injected into every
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
- **THEN** it includes the `GUIDE` text imported from `@cvgs/core`, with no duplicated copy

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

### Requirement: Per-node model routing is injected

The pipeline SHALL select the model per node through injected configuration rather than
hardcoded ids, and SHALL expose **one tier per node** — an extractor tier (`job_analyst`), an
analyst tier (`gap_analyst`), and a writer tier (`writer`) — passed through to the `LlmPort` on
each call. `libs/agents` MUST NOT import an LLM SDK or embed concrete model ids in graph logic.

Three tiers rather than two, because the three nodes are not the same kind of work and output
tokens dominate a run's cost: `job_analyst` performs mechanical extraction from a posting,
`gap_analyst` exercises judgement over evidence, and `writer` produces the rewrite and the
largest output. Collapsing extraction onto the analyst tier overpays for every run.

#### Scenario: Each node resolves to its own tier

- **WHEN** the pipeline is configured with distinct extractor, analyst, and writer tiers
- **THEN** `job_analyst` calls resolve to the extractor tier, `gap_analyst` to the analyst tier,
  and `writer` to the writer tier

#### Scenario: Graph logic is provider-agnostic

- **WHEN** the `libs/agents` source is inspected
- **THEN** it imports the `LlmPort` from `@cvgs/core` and no LLM provider SDK

## ADDED Requirements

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
