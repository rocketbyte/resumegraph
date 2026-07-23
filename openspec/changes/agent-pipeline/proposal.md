## Why

The tailoring intelligence is the product. Porting the proven Python prototype
(`job_analyst → gap_analyst → writer`) to a fixed LangGraph.js graph gives us deterministic,
priceable runs (exactly 3 LLM calls) with typed contracts between nodes — in-process with
the API so the long writer call can stream to the browser.

## What Changes

- Populate `libs/agents` with a **LangGraph.js `StateGraph`** implementing the fixed
  pipeline. No `interrupt()` and no checkpointer — the batched-form design removes the need.
- Three nodes, each producing a `libs/core` schema via structured output:
  - `job_analyst` → `JobSpec` (splits the posting into screenable, keyword-tagged reqs).
  - `gap_analyst` → `GapReport` (scores strong/partial/none; drafts one question per gap).
  - `writer` → `TailoredResume` (rewrites grounded ONLY in resume + answers; anything
    ungroundable goes to `still_missing`).
- Expose the graph as **two callable segments** matching the two API endpoints:
  `analyze(resume, job) → { job_spec, gap_report }` and
  `write({ job_spec, gap_report, answers, resume }) → TailoredResume` (streamable).
- Inject the shared `GUIDE` into every node's system prompt.
- Consume the `LlmPort` from `libs/core` — the graph never imports the Anthropic SDK
  directly; **per-node model routing** (Opus 4.8 for `writer`, Sonnet 5 for the analysts)
  is a config passed in, not hardcoded.

## Capabilities

### New Capabilities

- `tailoring-pipeline`: The LangGraph.js graph and its two segments (analyze, write) that
  turn a resume + posting (+ answers) into a structured, honestly-grounded tailored resume.

### Modified Capabilities

<!-- none -->

## Impact

- **New:** `libs/agents/src` graph, nodes, prompt assembly, model-routing config.
- **Dependencies:** `@langchain/langgraph`, `@langchain/anthropic` (behind the `LlmPort`
  adapter, not imported by graph logic), `@langchain/core`.
- **Cost/PII:** **This is the cost center.** ~$0.25 per completed run at prototype token
  volumes (~9.4k in / ~7.2k out across 3 calls); analysts on Sonnet save ~16%. Prompt
  caching does not apply (shared prefix < Opus's 4,096-token minimum). The graph handles
  raw resume text + answers (PII) but persists nothing — persistence is `runs-api`'s job.
  Runs MUST NOT be invokable without the metering enforced in `usage-metering-billing`.
