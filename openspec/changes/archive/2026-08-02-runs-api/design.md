## Context

`libs/agents` exposes `analyze`/`write`/`deriveQuestions` but nothing runs it. `runs-api` is
the HTTP seam: it runs the graph, holds the full resume server-side between the two calls (PII
that must never round-trip through the client), streams the writer, and owns the two adapters
that make the pipeline real — the Anthropic `LlmPort` and the Firestore `RunStore`.

Two ordering realities shape the design. `auth-accounts` (#7) and `usage-metering-billing`
(#8) come _after_ this change, yet the flow needs an owner id and a metering gate. So this
change defines both as **injected seams with dev defaults**: an `OwnerResolver` (dev: a header
/ fixed dev user) that #7 replaces with real Firebase Auth verification, and a `UsageMeter`
(dev: allow-all) that #8 replaces with the Stripe/Firestore meter. The call sites are wired now
so no run is ever created without passing through them — only the implementations arrive later.

## Goals / Non-Goals

**Goals:**

- The two endpoints + `GET /runs/:id`, validated at the boundary with Zod, owner-scoped.
- The Anthropic `LlmPort` adapter (structured output, streaming, token usage) and the Firestore
  `RunStore` adapter, both behind the `libs/core` ports.
- Server-side PII: resume text and answers live only in the run row; never returned to or
  re-sent by the client.
- Streamed writer over SSE; the batched form built from `deriveQuestions`.
- Fully testable offline: an in-memory `RunStore` + the fake `LlmPort` injected, no emulator or
  key required for the test graph.

**Non-Goals:**

- Real auth verification (#7) and real metering enforcement (#8) — only the seams here.
- Resume file upload / PDF parsing (#9); templates/export (#11-12). The API takes resume+job
  as text for now.

## Decisions

- **Shared HTTP contract in `libs/core`.** The request/response schemas (`CreateRunRequest`,
  `CreateRunResponse`, `Question`, `SubmitAnswersRequest`, `RunView`) live in `libs/core` so
  `apps/web` (which may import only core) reuses them — single source across API and UI. The
  `Question` type moves to core; `libs/agents` `deriveQuestions` returns the core `Question`.
- **Composition root in `apps/api`.** A `buildDeps()` reads env and assembles
  `{ pipeline, runStore, meter, owner }`. Production wiring: Anthropic adapter + Firestore
  store. Tests/dev inject fakes. Routes depend only on these interfaces, never on SDKs directly
  (SDKs are confined to the adapter files).
- **Anthropic adapter implements `LlmPort.structured`.** Uses `@langchain/anthropic` with
  structured output against the caller's Zod schema; throws `ValidationError` on non-conforming
  output (the pipeline's repair loop handles it); surfaces token usage; when `opts.stream`,
  forwards text deltas to `opts.onDelta`.
- **Firestore `RunStore` is owner-scoped.** `get`/`update` require `owner_id` and return
  nothing on mismatch (defense in depth atop the security rules). One `runs/{run_id}` doc.
- **Metering placement.** `POST /runs` calls `meter.reserve(owner)` before any LLM call; on
  analyze success `commit`, on failure `release`. This is the launch-gate call site; the
  allow-all default keeps dev open while #8 supplies enforcement.
- **Streaming with `streamSSE` (Hono).** `POST /runs/:id/answers` returns an SSE stream of
  `delta` events then a terminal `result` event; the run row is updated to `done` with the
  `TailoredResume` before the terminal event. Called on the function's direct URL (never a
  Hosting rewrite).

## Risks / Trade-offs

- [Structured streaming from Anthropic is partial-JSON-hard] → the adapter streams _text_
  deltas for progress UX and returns the final validated object; the UI shows progress, then
  swaps in the structured result. No dependence on partial-JSON parsing.
- [Dev owner seam could ship to prod] → the allow-all meter and header owner are explicitly
  dev-only, guarded behind env and replaced by #7/#8 before launch (metering-gate rule).
- [Emulator/key in tests] → avoided: endpoint tests inject the in-memory store + fake LLM.

## Migration Plan

Additive. New core contract schemas, two adapters, routes. No data migration. Rollback =
remove the routes + adapters; core contract schemas are additive and harmless.

## Open Questions

- SSE vs chunked NDJSON for the writer stream — leaning SSE for browser `EventSource`
  ergonomics; revisit if the web client prefers `fetch` + ReadableStream.
