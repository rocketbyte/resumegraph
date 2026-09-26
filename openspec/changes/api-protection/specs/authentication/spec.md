# authentication — Delta

## MODIFIED Requirements

### Requirement: Dev auth bypass for offline development

An env-gated dev mode SHALL allow local and test execution without Firebase Auth by using a dev
owner resolver, while the default (unset) behavior uses real token verification. The offline
test graph SHALL pass without Firebase Auth.

Dev mode — and the in-memory store — SHALL be refused in a deployed runtime. There the API SHALL
answer every owner-scoped request with `503` and report the misconfiguration, rather than trust
an identity taken from a request header.

#### Scenario: Dev mode resolves a fixed owner offline

- **WHEN** the API runs in dev-auth mode outside a deployed runtime
- **THEN** requests resolve to a dev owner without a Firebase token and the flow completes offline

#### Scenario: Default mode requires verification

- **WHEN** the API runs without the dev-auth flag set
- **THEN** the owner resolver is the Firebase token verifier

#### Scenario: Dev mode is refused when deployed

- **WHEN** the API runs in a deployed runtime with the dev-auth flag or the in-memory store set
- **THEN** an owner-scoped request is answered `503`, no identity is taken from its headers, and
  the misconfiguration is reported
