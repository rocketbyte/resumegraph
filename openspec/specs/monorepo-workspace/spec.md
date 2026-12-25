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

### Requirement: The web app's lint has no warnings

`nx lint web` SHALL fail when ESLint reports any warning, so a rule the project enables is either
followed or deliberately turned off, never ignored.

#### Scenario: A warning fails lint

- **WHEN** a change introduces code that ESLint reports as a warning in `apps/web`
- **THEN** `nx lint web` exits with a failure

#### Scenario: A clean tree passes

- **WHEN** `apps/web` has no ESLint errors or warnings
- **THEN** `nx lint web` passes

### Requirement: Web tests assert behaviour

`apps/web` tests SHALL exercise what a user can see and do — through roles, labels, text and the
requests a screen makes — or the rules of a module with real logic. They SHALL NOT assert class
names, stylesheet text, source text, or the internals of a dependency (`@resumekit/react`, shadcn,
Base UI), and SHALL NOT repeat a case another suite already covers. Each screen keeps the
minimum set that covers its main path, its main failure and the rules it owns.

#### Scenario: A refactor keeps behaviour

- **WHEN** markup, class names or styles change and the screen behaves the same
- **THEN** the web tests still pass

#### Scenario: A dependency changes internally

- **WHEN** the builder package changes its DOM structure without changing what the editor offers
- **THEN** no web test fails because of it

### Requirement: Workspace packages carry the product name

Internal packages SHALL be published under the `@resumegraph/*` scope, and the source export
condition SHALL be `@resumegraph/source`. No import, configuration or living document SHALL refer
to the former `@cvgs/*` scope.

#### Scenario: Importing the domain layer

- **WHEN** an app imports the domain schemas
- **THEN** it imports them from `@resumegraph/core`

### Requirement: Project configuration is TypeScript

Each project's ESLint configuration SHALL be an `eslint.config.ts`, and application `tsconfig`
files SHALL include only TypeScript sources.

#### Scenario: Linting a project

- **WHEN** `nx lint <project>` runs
- **THEN** ESLint loads that project's `eslint.config.ts`
