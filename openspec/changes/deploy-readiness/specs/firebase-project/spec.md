## MODIFIED Requirements

### Requirement: Monorepo libraries bundle into one function artifact

Building `apps/api` for deploy SHALL produce a single self-contained function artifact that
includes the workspace libraries it imports (`@cvgs/core`, `@cvgs/agents`) with a pruned
lockfile, so the deployed function has no unresolved workspace dependencies.

The deploy hook SHALL invoke the target that produces that artifact. A hook that runs only the
compile step ships a directory with no dependency manifest, and the function fails on its first
module resolution — the artifact mechanism existing is not sufficient if nothing calls it.

#### Scenario: Workspace deps are bundled, not dangling

- **WHEN** `apps/api` is built for deploy
- **THEN** the artifact contains the imported workspace libraries and a pruned lockfile with no
  unresolved `@cvgs/*` references

#### Scenario: The deploy hook produces a runnable artifact

- **WHEN** the configured predeploy command completes
- **THEN** the functions source directory contains a dependency manifest and the workspace
  modules, not just compiled JavaScript

## ADDED Requirements

### Requirement: Runtime credentials reach the deployed function

The deployed API SHALL receive its credentials from Cloud Functions v2 secrets bound to the
function, so their values are delivered from Secret Manager at runtime. This covers the
Anthropic API key, and the Stripe secret key when billing is enabled. Credentials MUST NOT
depend on an env file inside the functions source directory, because that directory is a
generated build artifact and any file placed in it is destroyed by the next build.

Adapters SHALL resolve credentials **lazily, at call time**, never captured at module load.
Functions v2 executes module load during deploy-time discovery, when no secret is bound; a key
read at construction is captured as `undefined` and the deployed function fails on every request
while appearing to deploy cleanly.

#### Scenario: The key is not captured during deploy-time discovery

- **WHEN** the composition root is loaded with no credential present in the environment
- **THEN** construction succeeds and no credential value is captured

#### Scenario: The key is read when a call is made

- **WHEN** the adapter issues a request after the environment supplies the credential
- **THEN** it uses the value present at call time

### Requirement: Non-secret runtime configuration reaches the deployed function

Non-secret runtime configuration — CORS origin, model tiers, auth and store mode — SHALL have a
defined path into the deployed function that survives the build, by being copied into the
functions source directory as part of the packaging target rather than committed inside it.

#### Scenario: Config survives a rebuild

- **WHEN** the packaging target runs after a clean build
- **THEN** the configured non-secret runtime values are present in the artifact

### Requirement: CORS is origin-pinned outside development

The API SHALL serve a wildcard CORS origin only when running in an explicit development mode.
Outside development, it SHALL use the configured origin, and when none is configured it SHALL
report the misconfiguration rather than silently serving `*` from a deployed origin.

#### Scenario: Wildcard is confined to dev

- **WHEN** the app is created without a configured CORS origin and without a dev-mode flag
- **THEN** the wildcard origin is not used and the misconfiguration is reported

#### Scenario: Configured origin is honored

- **WHEN** a CORS origin is configured
- **THEN** the app serves that origin in every mode
