# workspace-typescript-and-name

## Why

The workspace still carries the product's old name, `cvgs`, as the scope of every internal package
(`@cvgs/core`, `@cvgs/agents`, …), and its ESLint configs are the only JavaScript left in the
projects. Both are scaffolding a contributor meets first; both should say what the product is
and be written in the language the rest of the code is.

## What Changes

- Internal packages and the source export condition move from `@cvgs/*` to `@resumegraph/*`
  (`@resumegraph/core`, `@resumegraph/agents`, `@resumegraph/ui-tokens`, the apps, the root).
  Imports, Vite and TypeScript `customConditions`, docs and living specs follow.
- The six `eslint.config.mjs` files become `eslint.config.ts`, loaded by ESLint through `jiti`
  (already a dependency). Web and API `tsconfig` includes list only TypeScript.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `monorepo-workspace`: packages are named for the product; project configuration is TypeScript.

## Non-goals

- Runtime identifiers stay: `CVGS_*` environment variables, the `x-cvgs-render` header, Cloud
  resource names, span attribute names and the `cvgs.theme` storage key are bound to deployed
  configuration and saved preferences, and renaming them is a coordinated deploy of its own.
- The local emulator project id (`demo-cvgs`), which exported emulator data is keyed by.
- Release, load-test and build scripts under `tools/` and `apps/api/tools` stay `.mjs`.
- Historical OpenSpec change records keep the names they were written with.

## Impact

- **Code**: imports across `apps/*` and `libs/*`, every `package.json`, `tsconfig.base.json`,
  both Vite configs, `nx.json`, the ESLint configs, `pnpm-lock.yaml`.
- No runtime, API, data or PII change.
