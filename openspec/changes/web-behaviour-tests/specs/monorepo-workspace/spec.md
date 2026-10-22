# monorepo-workspace — Delta

## ADDED Requirements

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
