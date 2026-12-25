# monorepo-workspace — Delta

## ADDED Requirements

### Requirement: The web app's lint has no warnings

`nx lint web` SHALL fail when ESLint reports any warning, so a rule the project enables is either
followed or deliberately turned off, never ignored.

#### Scenario: A warning fails lint

- **WHEN** a change introduces code that ESLint reports as a warning in `apps/web`
- **THEN** `nx lint web` exits with a failure

#### Scenario: A clean tree passes

- **WHEN** `apps/web` has no ESLint errors or warnings
- **THEN** `nx lint web` passes
