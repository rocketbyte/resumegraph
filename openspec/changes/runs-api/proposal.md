## Why

The two-call batched-interview flow needs a server that runs the graph, holds the full
resume between calls (PII that must never round-trip through the client), and streams the
writer output. This is the seam between the agent pipeline and every client.

## What Changes

- Implement the two endpoints in `apps/api` (Hono) over `libs/agents` and `libs/core`:
  - `POST /runs` → runs the `analyze` segment; persists a run row keyed by `run_id`
    (resume text, job text, `job_spec`, `gap_report`); returns
    `{ run_id, match_score, questions[] }`.
  - `POST /runs/:id/answers` → loads the run, runs the `write` segment with the answers,
    persists the `TailoredResume`, and **streams** the writer output back to the client.
  - `GET /runs/:id` → run status + latest result (no resume text leaked beyond the owner).
- Persist run state via the `RunStore` port (Firestore adapter), never through the client.
- Validate all request/response bodies against `libs/core` Zod schemas at the boundary.
- Enforce ownership and the **metering hook**: creating a run calls `UsageMeter` in the
  same transaction (the enforcement itself lands in `usage-metering-billing`; this change
  wires the call site so no run can be created without passing through it).
- Provide the `LlmPort` adapter (`@langchain/anthropic`, operator-supplied API key) and
  the per-node model routing config, injected into the graph.

## Capabilities

### New Capabilities

- `runs-api`: The HTTP contract and server-side run lifecycle — analyze, batched answers,
  streamed rewrite, and the PII-safe persistence that carries state between the two calls.

### Modified Capabilities

<!-- none -->

## Impact

- **New:** `apps/api` routes, `RunStore` Firestore adapter, `LlmPort` Anthropic adapter,
  request/response validation, streaming handler.
- **Dependencies:** `@langchain/anthropic`, Firebase Admin SDK (Firestore). Depends on
  `firebase-platform` for project config/emulators and `auth-accounts` for the owner id.
- **Cost/PII:** Every `POST /runs` triggers billable LLM calls — it MUST be behind auth +
  metering before public exposure. Run rows contain full resume text and interview answers
  (PII): server-only, owner-scoped, and subject to the retention TTL + delete path defined
  in `pii-retention-deletion`.
