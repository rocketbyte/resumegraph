## ADDED Requirements

### Requirement: Marketing and application are hosted as separate targets

Hosting SHALL serve the commercial site and the application as **two independent targets**, each
with its own build output and its own origin: the commercial site at the apex domain and the
application at its own subdomain. Deploying one SHALL NOT require rebuilding or redeploying the
other, and continuous deployment SHALL publish both.

The application's origin SHALL be allowed by the API's CORS configuration and SHALL be present in
the authentication provider's authorized domains, or the application is unreachable from it.

#### Scenario: Each surface deploys independently

- **WHEN** the commercial site is deployed
- **THEN** the application's deployed artifact is unchanged, and the reverse also holds

#### Scenario: The application's origin is allowed by the API

- **WHEN** the application calls the API from its own subdomain
- **THEN** the request passes the CORS policy

#### Scenario: Sign-in works on the application's domain

- **WHEN** a user signs in on the application's subdomain
- **THEN** the authentication provider accepts that domain as authorized
