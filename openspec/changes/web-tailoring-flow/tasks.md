## 1. API client (apps/web)

- [x] 1.1 `src/api.ts`: typed client over `@cvgs/core` contracts — `intakeResume`, `intakeJob`,
      `createRun`, `submitAnswers` (SSE), `getRun`; base URL from `VITE_API_BASE_URL`
- [x] 1.2 Attach identity per request: `Authorization: Bearer <idToken>` (prod) or dev owner
      header (dev-auth); map 401 → a typed `Unauthorized` result
- [x] 1.3 `src/sse.ts`: a small SSE frame parser over a `ReadableStream` (delta/result frames)

## 2. State machine (apps/web)

- [x] 2.1 `src/hooks/useRun.ts`: states `idle → intake → analyzing → interview → writing →
      review | error`; owns `run_id`, `questions`, `answers`, `progress`, `result`
- [x] 2.2 One-question-at-a-time cursor; batch-submit on the last answer; consume the stream

## 3. Components (apps/web)

- [x] 3.1 `IntakePanel` (paste/upload resume + job box + gated Continue)
- [x] 3.2 `InterviewPanel` (one question, free-text answer, advance)
- [x] 3.3 `ResumeView` (renders `ResumeObject` + `changes` + `still_missing`)
- [x] 3.4 `TailorApp` orchestrator wiring the hook to the panels; replace the placeholder shell

## 4. Tests (apps/web)

- [x] 4.1 `useRun` with a mocked client: intake → interview → submit → review
- [x] 4.2 SSE parser: delta frames then a result frame parse correctly
- [x] 4.3 Continue gating; questions advance one at a time; 401 → signed-out

## 5. Validate

- [x] 5.1 `nx run-many -t typecheck lint test build` green
- [x] 5.2 `openspec validate web-tailoring-flow --strict` passes
