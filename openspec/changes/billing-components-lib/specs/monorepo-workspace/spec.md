## MODIFIED Requirements

### Requirement: Workspace project layout

The workspace SHALL enumerate its projects explicitly, under an Nx integrated monorepo using
pnpm, and SHALL expose each to TypeScript via a stable path alias under the `@cvgs/*` scope.

The projects SHALL be the applications `apps/web`, `apps/api`, and `apps/marketing`, and the
libraries `libs/core`, `libs/agents`, `libs/ui-tokens`, and the shared billing presentation
library. Adding a project SHALL update this enumeration in the same change, so the layout a
reader is given is the layout that exists.

#### Scenario: Projects are discoverable by Nx

- **WHEN** `nx show projects` is run at the workspace root
- **THEN** it lists exactly the enumerated projects and no others

#### Scenario: Shared types are importable across projects

- **WHEN** `apps/api` imports from `@cvgs/core`
- **THEN** the import resolves through the workspace path alias and type-checks without a
  relative path

#### Scenario: The shared presentation library is a project

- **WHEN** the workspace's projects are listed
- **THEN** the shared billing presentation library appears among them, with its own build, lint,
  and test targets

### Requirement: Enforced dependency boundaries

The workspace SHALL enforce architectural boundaries through Nx tags and the ESLint
`enforce-module-boundaries` rule. An `app` project MUST NOT be imported by any other
project. `libs/core` MUST NOT import any other internal project. `apps/api` MAY depend
only on `libs/core` and `libs/agents`. `libs/agents` MAY depend only on `libs/core`.

`apps/web` and `apps/marketing` MAY depend on `libs/core`, the token library, and the shared
presentation library, and on nothing else internal.

The shared presentation library MAY depend on `libs/core` and the token library, and on no
application. The **token library MUST continue to depend on nothing**, so that a library of style
values can never acquire a dependency on domain code.

#### Scenario: Illegal cross-app import is rejected

- **WHEN** code in `apps/web` imports from `apps/api`
- **THEN** `nx lint web` fails with an `enforce-module-boundaries` violation

#### Scenario: Domain layer stays framework-free

- **WHEN** code in `libs/core` imports from `libs/agents` or either app
- **THEN** `nx lint core` fails with an `enforce-module-boundaries` violation

#### Scenario: Legal dependency is allowed

- **WHEN** `libs/agents` imports schemas from `libs/core`
- **THEN** lint passes

#### Scenario: A surface may consume the presentation library

- **WHEN** `apps/web` or `apps/marketing` imports the shared presentation library
- **THEN** lint passes

#### Scenario: The presentation library may not reach an application

- **WHEN** the shared presentation library imports from any application project
- **THEN** lint fails with an `enforce-module-boundaries` violation

#### Scenario: The token library stays dependency-free

- **WHEN** the token library imports the domain library or the presentation library
- **THEN** lint fails with an `enforce-module-boundaries` violation
