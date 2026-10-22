# monorepo-workspace — Delta

## ADDED Requirements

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
