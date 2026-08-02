## ADDED Requirements

### Requirement: API verifies the Firebase ID token

The API SHALL resolve the caller's owner id by verifying a Firebase ID token supplied as
`Authorization: Bearer <token>`, using the injected owner resolver. A missing or invalid token
SHALL cause run endpoints to respond 401, and no run operation SHALL proceed for an
unauthenticated caller.

#### Scenario: Valid token resolves to the uid

- **WHEN** a request carries a valid Firebase ID token
- **THEN** the resolved owner id is the token's `uid` and the request proceeds

#### Scenario: Missing or invalid token is rejected

- **WHEN** a request to a run endpoint carries no token or an invalid one
- **THEN** the API responds 401 and performs no run operation and no LLM call

### Requirement: Owner scoping uses the verified identity

Every run and profile operation SHALL be scoped to the verified `uid`, so a caller can only
read or mutate their own runs and profile. The verified owner id SHALL be the same value used by
the `RunStore` owner scoping.

#### Scenario: A user cannot access another user's run

- **WHEN** an authenticated user requests a run owned by a different `uid`
- **THEN** the API does not return that run

### Requirement: Dev auth bypass for offline development

An env-gated dev mode SHALL allow local and test execution without Firebase Auth by using a dev
owner resolver, while the default (unset) behavior uses real token verification. The offline
test graph SHALL pass without Firebase Auth.

#### Scenario: Dev mode resolves a fixed owner offline

- **WHEN** the API runs in dev-auth mode
- **THEN** requests resolve to a dev owner without a Firebase token and the flow completes offline

#### Scenario: Default mode requires verification

- **WHEN** the API runs without the dev-auth flag set
- **THEN** the owner resolver is the Firebase token verifier

### Requirement: Web app exposes a Firebase Auth client helper

`apps/web` SHALL provide a Firebase Auth client helper exposing sign-in, sign-out, and
current-ID-token retrieval, initialized from environment configuration and able to target the
Auth emulator in development. The helper SHALL be UI-free so `web-tailoring-flow` wires it in.

#### Scenario: Helper yields a token for API calls

- **WHEN** a signed-in user requests the current ID token
- **THEN** the helper returns a token the client attaches as `Authorization: Bearer`
