# monorepo-workspace Specification

## Purpose

TBD - created by archiving change bootstrap-monorepo. Update Purpose after archive.

## Requirements

### Requirement: Workspace project layout

The workspace SHALL contain exactly four projects — `apps/web`, `apps/api`, `libs/core`,
and `libs/agents` — under an Nx integrated monorepo using pnpm, and SHALL expose each to
TypeScript via a stable path alias under the `@resumegraph/*` scope.

#### Scenario: Projects are discoverable by Nx

- **WHEN** `nx show projects` is run at the workspace root
- **THEN** it lists `web`, `api`, `core`, and `agents` and no others

#### Scenario: Shared types are importable across projects

- **WHEN** `apps/api` imports from `@resumegraph/core`
- **THEN** the import resolves through the workspace path alias and type-checks without a
  relative path

### Requirement: Enforced dependency boundaries

The workspace SHALL enforce architectural boundaries through Nx tags and the ESLint
`enforce-module-boundaries` rule. An `app` project MUST NOT be imported by any other
project. `libs/core` MUST NOT import any other internal project. `apps/web` MUST depend
only on `libs/core`. `apps/api` MAY depend only on `libs/core` and `libs/agents`.
`libs/agents` MAY depend only on `libs/core`.

#### Scenario: Illegal cross-app import is rejected

- **WHEN** code in `apps/web` imports from `apps/api`
- **THEN** `nx lint web` fails with an `enforce-module-boundaries` violation

#### Scenario: Domain layer stays framework-free

- **WHEN** code in `libs/core` imports from `libs/agents` or either app
- **THEN** `nx lint core` fails with an `enforce-module-boundaries` violation

#### Scenario: Legal dependency is allowed

- **WHEN** `libs/agents` imports schemas from `libs/core`
- **THEN** lint passes

### Requirement: Unified build, test, lint, and typecheck graph

The workspace SHALL provide `build`, `test`, `lint`, and `typecheck` targets runnable
through Nx for every project, and `nx affected` SHALL restrict execution to projects
impacted by a change.

#### Scenario: Full graph is green on a clean checkout

- **WHEN** `nx run-many -t lint typecheck test build` is run after install
- **THEN** all four projects complete successfully

#### Scenario: Affected scoping works

- **WHEN** only `libs/core` is modified and `nx affected -t test` is run
- **THEN** the task set includes `core` and its dependents (`agents`, `api`, `web`) and
  excludes unrelated projects

### Requirement: Reproducible local dev and CI entrypoints

The workspace SHALL provide an `.env.example` documenting all required environment
variables and a CI workflow that runs lint, typecheck, test, and build on every push via
`nx affected`. Secrets and generated Firebase artifacts SHALL be git-ignored.

#### Scenario: Environment contract is documented

- **WHEN** a new contributor copies `.env.example` to `.env`
- **THEN** every variable the projects read at boot is present as a documented placeholder

#### Scenario: Secrets never enter version control

- **WHEN** a `.env` file or a Firebase service-account JSON exists in the working tree
- **THEN** `git status` does not list it as tracked or untracked-to-be-added
