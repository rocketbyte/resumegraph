## Context

The Python prototype (`../cvAnalizer/cv_tailor.py`) is the behavioral reference: a fixed
LangGraph `StateGraph` of `job_analyst → gap_analyst → interviewer → writer`, each node an
LLM call with structured output, all sharing one `GUIDE` constant. This change ports that
graph to LangGraph.js in `libs/agents` **faithfully** — same order, same prompt intent, same
schemas — while raising it to production maturity (validation/repair, model routing,
streaming, cost attribution). The one deliberate divergence is architectural, not
behavioral: the prototype's `interrupt()`-based interviewer is removed because the product
uses a **batched-interview form**; the graph is split at that seam into two callable
segments instead of pausing.

## Goals / Non-Goals

**Goals:**

- Reproduce the prototype's behavior: identical `GUIDE`, the same three agent roles with the
  same instructions, the never-invent grounding, `still_missing` as the honesty backstop.
- Deterministic, priceable runs: exactly 3 LLM calls per completed run, typed contracts
  between nodes (the `libs/core` schemas).
- Production maturity: structured-output validation with bounded repair/retry, per-node
  model routing, streamed writer output, and per-run token/cost attribution.
- Provider-agnostic: the graph calls the `LlmPort` from `libs/core`; no LLM SDK import in
  graph logic.

**Non-Goals:**

- No HTTP, persistence, auth, or metering (those are `runs-api` / later changes).
- No `interrupt()` / checkpointer — the batched form replaces the interviewer node.
- No open-ended planning/agent loop — the graph stays fixed.

## Decisions

- **Two segments, one graph definition.** Expose `analyze(resume, job) → { job_spec,
gap_report }` (nodes `job_analyst`, `gap_analyst`) and `write({ job_spec, gap_report,
answers, resume }) → TailoredResume` (node `writer`). Between them the client answers the
  batched form; state is carried by `runs-api`, not by a checkpointer. Rationale: matches the
  two API endpoints exactly and keeps each segment a pure function of its inputs.
- **Faithful prompt port.** The system prompts for each node carry over the prototype's
  intent verbatim in meaning: `job_analyst` = technical recruiter splitting compound reqs and
  marking `must_have` only when absence rejects; `gap_analyst` = strict auditor, `strong`
  needs explicit proof, one question per weak req, never assume the candidate lacks it;
  `writer` = rewrite grounded only in resume + answers, cover every groundable `must_have`
  with the posting's keywords verbatim, everything else to `still_missing`. `GUIDE` from
  `libs/core` is injected into every node.
- **Structured output through `LlmPort.structured(schema, …)`.** Each node passes its
  `libs/core` schema; the port returns a validated object. On a validation failure the node
  performs a **bounded repair retry** (re-prompt with the validation error, max N attempts)
  before surfacing a typed pipeline error. This is the maturity gap over the prototype, which
  assumed well-formed output.
- **Per-node model routing as injected config**, not hardcoded: `writer` → Opus 4.8 (quality-
  sensitive rewrite), `job_analyst`/`gap_analyst` → Sonnet 5 (structured extraction, ~16%
  cheaper/run). Routing is a parameter on the port call so `runs-api` owns the actual model
  ids and can override per environment.
- **Streaming only where it pays.** The `writer` (60–120s) streams tokens; the analysts are
  awaited. The segment API returns an async iterable for `write` and a plain promise for
  `analyze`.
- **Determinism + observability seams.** Temperature and any sampling knobs are explicit;
  each node reports token usage so `runs-api` can attribute ~$0.25/run cost. `Clock`/
  `IdGenerator` from `libs/core` are injected for reproducible tests.

## Risks / Trade-offs

- [Structured output occasionally invalid] → bounded repair-retry with the validation error;
  cap attempts and fail typed rather than loop (protects cost).
- [Prompt drift from the proven prototype changes results] → lock the prompt intent behind a
  snapshot/smoke test that runs the graph on the prototype's sample resume + posting and
  asserts shape + grounding invariants (no invented employer/date/metric; `still_missing`
  populated when a must_have is unprovable).
- [Model routing coupling] → keep model ids out of `libs/agents`; the library ships defaults
  only as named tiers (`writerModel`, `analystModel`) resolved by the caller.
- [No caching savings] → accepted; Opus's 4,096-token minimum cacheable prefix exceeds the
  ~1,500-token shared prefix, so prompt caching fails silently. Document, don't fight it.

## Migration Plan

Additive to an empty `libs/agents`. Behavioral parity is verified against the Python
prototype via the smoke test, not a data migration. Rollback = revert the library.

## Open Questions

- Repair-retry attempt cap (default 2) and whether a repair uses the same model tier or
  temporarily downgrades — resolve during implementation against observed failure rates.
- Whether to keep an internal `interviewer` pure-function that maps `GapReport` → questions
  (no LLM) for reuse by `runs-api`, or inline that mapping in the API. Leaning: a pure helper
  in `libs/agents` so the question-derivation logic lives with the graph.
