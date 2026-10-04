# api-protection (delta)

## MODIFIED Requirements

### Requirement: Requests can be required to come from the real app

The API SHALL verify a Firebase App Check token from `X-Firebase-AppCheck` according to `CVGS_APP_CHECK`:

- `off` (the default) SHALL NOT check;
- `monitor` SHALL log a missing or invalid token and serve the request;
- `enforce` SHALL refuse it with `401 { error: "app_check_failed" }`.

`/health`, the payment webhook and the public template catalog (`GET /templates`, which the deploy's smoke test reads without a token) SHALL be exempt. The web SHALL attach a token when a site key is configured.

The web SHALL obtain a token only when a request needs one and reuse it for its lifetime, never
refreshing in the background, so idle sessions spend no reCAPTCHA assessments. When a site key is
configured, reCAPTCHA's notice SHALL be shown on the sign-in page in place of its badge, and the
privacy policy SHALL disclose that the application uses reCAPTCHA.

#### Scenario: Enforced and missing

- **WHEN** `CVGS_APP_CHECK=enforce` and a request to `GET /runs` carries no token
- **THEN** the response is 401 `app_check_failed`

#### Scenario: Monitored and missing

- **WHEN** `CVGS_APP_CHECK=monitor` and a request carries no token
- **THEN** it is served, and the absence is logged

#### Scenario: The template catalog is exempt

- **WHEN** `CVGS_APP_CHECK=enforce` and the deploy's smoke test requests `GET /templates` with no token
- **THEN** it is served

#### Scenario: The webhook is exempt

- **WHEN** `CVGS_APP_CHECK=enforce` and the payment provider posts a webhook
- **THEN** it is processed without a token

#### Scenario: An idle tab spends nothing

- **WHEN** the application is open with a valid token and makes no request
- **THEN** no new token is requested

#### Scenario: The notice replaces the badge

- **WHEN** a site key is configured and the sign-in page is shown
- **THEN** reCAPTCHA's notice is visible and its corner badge is not
