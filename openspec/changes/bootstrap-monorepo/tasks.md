## 1. Workspace baseline

- [x] 1.1 Create Nx integrated workspace (pnpm) with `apps/` + `libs/` layout — _done during bootstrap_
- [x] 1.2 Retarget package scope to `@cvgs/*` and set `pnpm-workspace.yaml` to `apps/*`,`libs/*` — _done_
- [x] 1.3 Harden root `.gitignore` for secrets, `.env`, and Firebase artifacts — _done_
- [x] 1.4 Add root `.env.example` documenting every env var the projects will read

## 2. Library skeletons (libs/core, libs/agents)

- [x] 2.1 `libs/core`: generate `@nx/js` library, tag `scope:core`,`type:lib`, add `zod`, export an empty typed barrel from `src/index.ts`
- [x] 2.2 `libs/agents`: generate `@nx/js` library, tag `scope:agents`,`type:lib`, export an empty barrel; add nothing LLM-specific yet
- [x] 2.3 Confirm `libs/agents` can import `@cvgs/core` and `libs/core` cannot import `agents`

## 3. App skeletons (apps/web, apps/api)

- [x] 3.1 `apps/web`: generate `@nx/react` + `@nx/vite` app, tag `scope:web`,`type:app`, render a placeholder shell
- [x] 3.2 `apps/api`: generate `@nx/node` app, tag `scope:api`,`type:app`, add `hono` + `@hono/node-server`, expose `GET /health`
- [x] 3.3 Verify `apps/api` may import `@cvgs/core` and `@cvgs/agents`; `apps/web` may import only `@cvgs/core`

## 4. Boundaries & tooling

- [x] 4.1 Configure `@nx/enforce-module-boundaries` with the tag table from design.md
- [x] 4.2 Add ESLint + Prettier config shared across projects
- [x] 4.3 Confirm `build`,`test`,`lint`,`typecheck` targets exist for all four projects
- [x] 4.4 Add a boundary-violation test (temporary illegal import) to prove lint rejects it, then revert

## 5. CI

- [x] 5.1 Add CI workflow running `nx affected -t lint typecheck test build` on push/PR
- [x] 5.2 Run `nx run-many -t lint typecheck test build` locally and confirm green

## 6. Validate

- [x] 6.1 `openspec validate bootstrap-monorepo --strict` passes
- [x] 6.2 `nx show projects` lists exactly `web`, `api`, `core`, `agents`
