## MODIFIED Requirements

### Requirement: CORS is origin-pinned outside development

The API SHALL serve a wildcard CORS origin only when running in an explicit development mode.
Outside development, it SHALL use the configured origins, and when none is configured it SHALL
report the misconfiguration rather than silently serving `*` from a deployed origin.

The configuration SHALL accept **one or more** origins. A request SHALL be served when its origin
matches any configured entry, and SHALL be refused when it matches none. Where the deployment
widens the policy to the preview channels of a Hosting site, that widening SHALL derive from
**each** Hosting-style entry, so that configuring a custom primary domain alongside the Hosting
site does not withdraw preview access.

The allowed request headers SHALL include the **distributed-trace context headers**, so that a
browser propagating trace context to the API passes preflight. Omitting them does not degrade
tracing — it fails every cross-origin API call.

#### Scenario: Wildcard is confined to dev

- **WHEN** the app is created without a configured CORS origin and without a dev-mode flag
- **THEN** the wildcard origin is not used and the misconfiguration is reported

#### Scenario: Configured origin is honored

- **WHEN** a CORS origin is configured
- **THEN** the app serves that origin in every mode

#### Scenario: Any configured origin is honored

- **WHEN** several origins are configured and a request arrives from one of them
- **THEN** that origin is served

#### Scenario: An unlisted origin is refused

- **WHEN** a request arrives from an origin that is not configured and is not a preview channel of
  a configured Hosting site
- **THEN** no allow-origin is served

#### Scenario: Previews survive a custom primary domain

- **WHEN** a custom domain is configured alongside the Hosting site and a request arrives from a
  preview channel of that site
- **THEN** the preview origin is served

#### Scenario: Trace context passes preflight

- **WHEN** the browser preflights a request declaring the trace context headers
- **THEN** those headers are among the allowed request headers and the request proceeds

### Requirement: Non-secret runtime configuration reaches the deployed function

Non-secret runtime configuration SHALL have a defined path into the deployed function that survives
the build, by being copied into the functions source directory as part of the packaging target
rather than committed inside it. That configuration comprises the CORS origin, the model tiers, the
auth and store mode, and the **observability destination, deployment environment, release, and
trace sample rate**.

Continuous deployment SHALL supply the deployment environment to **both** runtime surfaces: the
production environment for deploys of the main branch, and the non-production environment for every
other deploy, including ephemeral preview deployments. It SHALL supply the released commit as the
release identifier.

#### Scenario: Config survives a rebuild

- **WHEN** the packaging target runs after a clean build
- **THEN** the configured non-secret runtime values are present in the artifact

#### Scenario: Production deploys declare the production environment

- **WHEN** continuous deployment publishes from the main branch
- **THEN** both the API artifact and the browser bundle are built with the production environment
  and the released commit

#### Scenario: Preview deploys declare the non-production environment

- **WHEN** continuous deployment publishes an ephemeral preview
- **THEN** the browser bundle is built with the non-production environment, so preview traffic is
  not recorded as production
