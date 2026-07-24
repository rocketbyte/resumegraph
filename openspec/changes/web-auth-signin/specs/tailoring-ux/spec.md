## MODIFIED Requirements

### Requirement: API calls carry the auth token and reuse core types

The SPA's API client SHALL attach the caller's identity (`Authorization: Bearer <idToken>` in
production, the dev owner in dev-auth) to every request, and SHALL type requests/responses with
the shared `@cvgs/core` schemas.

When a request is rejected for missing or invalid credentials, the app SHALL present a
signed-out state that **offers a working sign-in action** — the signed-out state MUST NOT be a
dead end from which the user cannot authenticate.

#### Scenario: Requests are authenticated

- **WHEN** the client issues any owner-scoped request
- **THEN** it includes the caller's identity header

#### Scenario: A 401 surfaces as signed-out

- **WHEN** an owner-scoped request returns 401
- **THEN** the app presents a signed-out state rather than proceeding

#### Scenario: The signed-out state can be exited

- **WHEN** the app is in a signed-out state
- **THEN** a sign-in control is present that initiates authentication

## ADDED Requirements

### Requirement: The app reflects live authentication state

The SPA SHALL track Firebase authentication state as it changes, not only at load, and SHALL
present a sign-in control when signed out and a sign-out control when signed in. The auth helper
SHALL expose this state through a UI-free subscription so the app reacts without importing the
provider SDK directly.

#### Scenario: Signed-out shows sign-in

- **WHEN** no user is authenticated
- **THEN** the header presents a sign-in control

#### Scenario: Signed-in shows sign-out

- **WHEN** a user is authenticated
- **THEN** the header presents a sign-out control and not the sign-in control

#### Scenario: State changes are observed

- **WHEN** authentication state changes after the app has loaded
- **THEN** the presented control updates to match without a page reload
