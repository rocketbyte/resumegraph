## Context

Greenfield repo. Nx 23 (integrated, TypeScript solution style with project references) and
pnpm are already installed at the root; `apps/` and `libs/` directories exist but hold no
projects yet. The target runtime split is fixed by the product design: a static React SPA,
a Node/Hono API on Firebase Cloud Functions v2, and two pure libraries (domain + agents).
This change only stands up the shell — no business logic.

## Goals / Non-Goals

**Goals:**

- A workspace where `nx affected -t lint typecheck test build` is green with the four
  empty projects present.
- Dependency boundaries that make the clean-architecture rules mechanical, not aspirational.
- One shared TypeScript + Zod type system reachable from every project via path aliases.

**Non-Goals:**

- No agent logic, API endpoints, UI screens, Firebase SDK wiring, or Stripe — each arrives
  in its own change.
- No deployment/hosting setup beyond config placeholders (that is `firebase-platform`'s job).
- No auth, metering, or persistence.

## Decisions

- **Nx integrated + pnpm, TS project references.** Keeps builds incremental and boundaries
  enforceable. Chosen over a package-based/Turborepo setup because Nx's `enforce-module-
boundaries` ESLint rule + affected graph are exactly the guardrails a clean-architecture
  monorepo needs.
- **Four projects, tagged.** Tags drive the boundary rule:
  | Project                                                                              | tags                       | may depend on              |
  | ------------------------------------------------------------------------------------ | -------------------------- | -------------------------- |
  | `apps/web`                                                                           | `scope:web`, `type:app`    | `libs/core`                |
  | `apps/api`                                                                           | `scope:api`, `type:app`    | `libs/core`, `libs/agents` |
  | `libs/agents`                                                                        | `scope:agents`, `type:lib` | `libs/core`                |
  | `libs/core`                                                                          | `scope:core`, `type:lib`   | (nothing internal)         |
  | `type:app` can never be depended upon; `libs/core` is the sink everything points at. |
- **Hono for `apps/api`.** Lightweight, runtime-agnostic; runs unchanged inside a single
  Cloud Functions v2 Node handler and locally via `@hono/node-server`. Chosen over
  Express (heavier) and NestJS (too much framework for a 2-endpoint API).
- **Vite + React for `apps/web`.** Static output → Firebase Hosting at ~zero cost. Chosen
  over Next.js because we do not need SSR and static hosting is cheaper and simpler.
- **Zod as the single source of truth** in `libs/core`; TS types are `z.infer`red. The same
  schemas validate API I/O, constrain LLM structured output, and type the UI.
- **Vitest** as the one test runner across all projects (native ESM/TS, fast).

## Risks / Trade-offs

- [Cloud Functions v2 bundling of a monorepo lib] → Keep `apps/api` build self-contained
  (bundle `libs/*` in, deploy a single artifact); validated when `firebase-platform` lands.
- [TS project-reference friction with Vite] → Use the Nx `@nx/vite` + `@nx/react` presets
  which configure references correctly; avoid hand-rolling tsconfigs.
- [Boundary rules feel heavy for a small team] → They are cheap now and prevent the
  expensive untangling later; the tag table above is the whole mental model.

## Migration Plan

Not applicable — additive scaffolding on an empty repo. Rollback = delete the generated
projects; nothing external is provisioned.

## Open Questions

- Exact Cloud Functions v2 packaging (bundled vs. workspace-hoisted `node_modules`) is
  deferred to the `firebase-platform` change, where it can be validated against a real deploy.
