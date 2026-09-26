# api-protection

## ADDED Requirements

### Requirement: Requests can be required to come from the real app

The API SHALL verify a Firebase App Check token from `X-Firebase-AppCheck` according to `CVGS_APP_CHECK`:

- `off` (the default) SHALL NOT check;
- `monitor` SHALL log a missing or invalid token and serve the request;
- `enforce` SHALL refuse it with `401 { error: "app_check_failed" }`.

`/health` and the payment webhook SHALL be exempt. The web SHALL attach a token when a site key is configured.

#### Scenario: Enforced and missing

- **WHEN** `CVGS_APP_CHECK=enforce` and a request to `GET /runs` carries no token
- **THEN** the response is 401 `app_check_failed`

#### Scenario: Monitored and missing

- **WHEN** `CVGS_APP_CHECK=monitor` and a request carries no token
- **THEN** it is served, and the absence is logged

#### Scenario: The webhook is exempt

- **WHEN** `CVGS_APP_CHECK=enforce` and the payment provider posts a webhook
- **THEN** it is processed without a token

### Requirement: Password accounts can be required to verify their email

When `CVGS_REQUIRE_VERIFIED_EMAIL=1`, the API SHALL refuse every request that creates or changes data (any method other than `GET`) from a password account whose email is not verified, with `403 { error: "email_unverified" }`. `PATCH /me` and `DELETE /me` SHALL be exempt, and reads SHALL be served, so the app still renders, and the person can still export their data or leave. Accounts signed in with Google SHALL NOT be affected. The web SHALL send a verification email at sign-up and, when configured, show a banner that can resend it and re-check it.

#### Scenario: Unverified account starts a run

- **WHEN** the flag is on and an unverified password account calls `POST /runs`
- **THEN** the response is 403 `email_unverified` and no allowance is drawn

#### Scenario: Unverified account can still leave

- **WHEN** the flag is on and an unverified password account calls `DELETE /me`
- **THEN** the deletion proceeds
