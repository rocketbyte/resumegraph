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
