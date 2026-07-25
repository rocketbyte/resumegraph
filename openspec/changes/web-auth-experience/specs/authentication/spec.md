## MODIFIED Requirements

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
