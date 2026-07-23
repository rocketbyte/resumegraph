## Why

Every other feature (agent pipeline, API, web app, billing) needs a place to live with
enforced boundaries, shared types, and a repeatable build. Standing up the Nx monorepo and
its clean-architecture skeleton first is what lets those features be built in parallel
without cross-contamination or rework.

## What Changes

- Establish an **Nx integrated monorepo** (pnpm) with an `apps/` + `libs/` layout.
- Create the four project skeletons the architecture requires:
  - `apps/web` — Vite + React SPA (empty shell).
  - `apps/api` — Hono app targeting Firebase Cloud Functions v2 (health route only).
  - `libs/core` — framework-free domain layer (Zod schemas + types + ports). Empty barrel.
  - `libs/agents` — LangGraph.js pipeline package. Empty barrel.
- Enforce **module boundaries** via Nx tags (`scope:*`, `type:app|lib`): no app imports
  another app; libs never import apps; only `libs/agents` and `apps/api` may import the LLM.
- Wire shared tooling: TypeScript project references, ESLint (with boundary rule),
  Prettier, Vitest, and a single `typecheck`/`lint`/`test`/`build` graph through Nx.
- Add local-dev + CI plumbing: `.env.example`, Firebase config placeholders, and a CI
  workflow that runs `nx affected` for lint/typecheck/test/build.

## Capabilities

### New Capabilities

- `monorepo-workspace`: The Nx workspace contract — project layout, enforced dependency
  boundaries, shared build/test/lint targets, and the local-dev + CI entrypoints that all
  later features depend on.

### Modified Capabilities

<!-- none — this is the first change -->

## Impact

- **New:** root Nx config, `apps/web`, `apps/api`, `libs/core`, `libs/agents` skeletons,
  ESLint boundary config, CI workflow.
- **Dependencies added:** `@nx/react`, `@nx/vite`, `@nx/node`, `@nx/eslint`, `hono`,
  `vitest`, `zod` (dev/runtime as appropriate). No LLM or Firebase SDK wiring yet — those
  arrive with the features that use them.
- **Cost/PII:** none. No LLM calls, no personal data, no external services provisioned in
  this change. It is pure scaffolding.
