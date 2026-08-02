## Context

The API exposes intake, `POST /runs` (returns the batched questions), `POST /runs/:id/answers`
(SSE stream), and `GET /runs/:id`. The web app must present the batched questions **one at a
time** while the backend stays a two-call flow, consume the SSE stream, and render the structured
`TailoredResume`. Types come from `@cvgs/core` so the UI never re-declares the contract.

## Goals / Non-Goals

**Goals:**

- The MVP screen: intake (left) → interview (right, one question at a time) → streamed review.
- A typed API client attaching `Authorization: Bearer <idToken>` from the auth helper.
- SSE consumption of the writer stream (progress, then the final resume).
- A `useRun` state machine that is unit-testable with a mocked client.

**Non-Goals:**

- Templates/PDF export (#11-12); settings; SSR.

## Decisions

- **One-at-a-time over the batched backend.** `POST /runs` returns all `questions[]`; the UI
  holds them and advances an index, collecting a free-text answer per question. On the last
  answer it submits the whole batch to `POST /runs/:id/answers`. The backend never changes; the
  sequential UX is pure presentation, exactly as specified.
- **SSE via `fetch` + ReadableStream, not `EventSource`.** The stream endpoint is a POST needing
  an auth header, which `EventSource` can't send. The client streams the response body, parses
  `event:`/`data:` frames, invokes `onDelta` for progress, and resolves on the `result` frame.
- **State machine in `useRun`.** States: `idle → intake → analyzing → interview → writing →
review` (+ `error`). The hook owns `run_id`, `questions`, `answers`, streamed `progress`, and
  the final `TailoredResume`. Components are thin and driven by the hook, so logic is tested
  without the DOM.
- **Contract reuse.** `CreateRunResponse`, `Question`, `SubmitAnswersRequest`, `TailoredResume`,
  `ResumeObject` come from `@cvgs/core` (web → core is the only allowed dependency).
- **Auth token attached per request.** The client calls `getIdToken()` (dev: emulator/dev-auth
  header) and sets the bearer header; a 401 surfaces as a signed-out state.
- **Resume view renders the structure.** The review step renders `ResumeObject`
  (headline/summary/skills/experience/education) plus the `changes` and `still_missing` audit —
  no PDF yet.

## Risks / Trade-offs

- [SSE parsing edge cases] → a small, tested frame parser; the terminal `result` frame carries
  the full JSON so a dropped delta only affects progress cosmetics, not correctness.
- [Token attach in dev] → the client works with `CVGS_AUTH=dev` (no real token) by sending the
  dev owner header, and with real Firebase tokens in prod — one code path, env-driven.

## Migration Plan

Replaces the generated `apps/web` placeholder with the flow. No data. Rollback = restore the
placeholder shell.

## Open Questions

- Whether to add optimistic "analyzing…" skeletons vs a spinner — cosmetic, decide during build.
