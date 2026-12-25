## MODIFIED Requirements

### Requirement: API verifies the Firebase ID token

The API SHALL resolve the caller's owner id by verifying a Firebase ID token supplied as
`Authorization: Bearer <token>`, using the injected owner resolver. A missing or invalid token
SHALL cause run endpoints to respond 401, and no run operation SHALL proceed for an
unauthenticated caller.

The resolved identity SHALL carry the token's sign-in provider. A token whose provider is
`anonymous` SHALL be treated as a **guest**, not as an account: it SHALL be served only on the guest
allowlist defined by the `guest-access` capability, and every other request carrying it SHALL be
refused with `403 account_required` before any operation runs.

#### Scenario: Valid token resolves to the uid

- **WHEN** a request carries a valid Firebase ID token
- **THEN** the resolved owner id is the token's `uid` and the request proceeds

#### Scenario: Missing or invalid token is rejected

- **WHEN** a request to a run endpoint carries no token or an invalid one
- **THEN** the API responds 401 and performs no run operation and no LLM call

#### Scenario: An anonymous token is not an account

- **WHEN** a request carries a valid anonymous ID token for a route outside the guest allowlist
- **THEN** the API responds 403 `account_required` and performs no operation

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

The helper SHALL also provide **anonymous sign-in** for guest sessions, **linking** a Google or
email/password credential to the current anonymous user, reading whether the current user is a
guest, and forcing an ID-token refresh after linking. Linking SHALL surface the provider's
"already in use" errors to the caller unchanged so the claim path can handle them.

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

#### Scenario: Linking keeps the guest's uid

- **WHEN** the helper links an email/password credential to the current anonymous user
- **THEN** the user's `uid` is unchanged and the refreshed token's provider is `password`
