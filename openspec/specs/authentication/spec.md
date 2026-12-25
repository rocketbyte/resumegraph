# authentication Specification

## Purpose

TBD - created by archiving change auth-accounts. Update Purpose after archive.

## Requirements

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

### Requirement: Web app exposes a Firebase Auth client helper

`apps/web` SHALL provide a Firebase Auth client helper exposing sign-in, sign-out, and
current-ID-token retrieval, initialized from environment configuration and able to target the
Auth emulator in development. The helper SHALL be UI-free so the auth and app-shell surfaces wire
it in.

The helper SHALL support multiple sign-in methods that all yield a Firebase ID token: **Google**
sign-in, **email/password** sign-in, **email/password account creation**, and **sending a
password-reset email**. These methods SHALL remain UI-free (returning results or throwing
provider errors without rendering) and SHALL use the same initialized, emulator-aware client.
Passwords SHALL be passed only to the Firebase SDK and never stored or logged by application code.
The server-side token verification and owner resolution SHALL be unchanged and method-agnostic —
any of these methods produces an ID token the existing verifier resolves to a `uid`.

#### Scenario: Helper yields a token for API calls

- **WHEN** a signed-in user requests the current ID token
- **THEN** the helper returns a token the client attaches as `Authorization: Bearer`

#### Scenario: Email/password sign-in yields a verifiable token

- **WHEN** a user signs in with email and password through the helper
- **THEN** the resulting ID token is resolved to the user's `uid` by the unchanged server verifier

#### Scenario: Account creation is available through the helper

- **WHEN** the helper is asked to create an account with an email and password
- **THEN** it creates the account via the Firebase SDK and yields an authenticated session

#### Scenario: Password reset is available through the helper

- **WHEN** the helper is asked to send a password-reset email for an address
- **THEN** it requests the reset via the Firebase SDK without rendering any UI

#### Scenario: Passwords are not persisted by app code

- **WHEN** any password method is invoked
- **THEN** the password is passed only to the Firebase SDK and is not stored or logged by the app

### Requirement: The extension signs in with a token minted for the signed-in caller

The API SHALL expose `POST /auth/extension-token`, which returns a Firebase custom token for the
verified caller's uid and for no other. It SHALL refuse guests (anonymous sign-ins), SHALL be rate
limited per account, and a failure to mint SHALL be reported like any other failure. The token
SHALL carry no claims beyond the uid.

#### Scenario: A signed-in candidate connects the extension

- **WHEN** a caller with a valid ID token calls the endpoint
- **THEN** the response carries a custom token for that caller's uid

#### Scenario: A guest cannot connect

- **WHEN** a guest (anonymous) caller calls the endpoint
- **THEN** it is refused and no token is minted

#### Scenario: Repeated requests are limited

- **WHEN** an account exceeds the hourly limit
- **THEN** further requests are refused until the window resets
