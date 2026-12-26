# api-protection Specification

## Purpose

TBD - created by archiving change api-protection. Update Purpose after archive.

## Requirements

### Requirement: Request bodies are bounded before they are read

The API SHALL refuse a request body larger than its route's limit before reading it into memory,
with `413`. Upload routes (`POST /intake/resume`, `POST /career-profile/sources`) SHALL allow 7 MB;
every other route SHALL allow 1 MB. The limit SHALL hold when the `Content-Length` header is
absent or understates the body.

#### Scenario: An oversized upload is refused unread

- **WHEN** a request to `POST /intake/resume` carries an 8 MB body
- **THEN** the API responds `413` without parsing it

#### Scenario: A JSON route has a small limit

- **WHEN** a request to `PATCH /me` carries a 2 MB body
- **THEN** the API responds `413`

### Requirement: Expensive unmetered work is rate limited per account

The API SHALL limit, per account per hour, the routes that do costly work without drawing on the
allowance — upload and text extraction, career profile source addition, PDF export, and rewriting
a run (`POST /runs/:id/answers`, which re-runs the most expensive model call on an allowance already
spent) — and the work a plan may include without a monthly limit: writing a cover letter, a translation
that calls the model, and grading an assessment. They SHALL be counted in a store shared by every
instance. A request over the limit SHALL be refused with `429` and a
`Retry-After` header giving the seconds until the window resets. Limits SHALL be configurable per
environment.

Work a plan may include without a monthly limit SHALL also have a daily limit per account: 40 cover
letters, 25 translations, 25 career profile additions and 10 graded assessments. Writing a resume again SHALL have a daily limit of 25. The first writing of a resume SHALL NOT count towards it, and making resumes SHALL have no daily limit.

The daily limits SHALL be held by the API only. They SHALL NOT appear in shared code sent to a browser, in a
response, or in any text a customer reads.

No route that calls a model SHALL be reachable without either an allowance or a daily limit. The refusal SHALL
come before anything is reserved, and SHALL NOT be reported as a spent allowance.

If the counter store is unavailable the request SHALL proceed and the failure SHALL be reported.

#### Scenario: The limit is enforced across instances

- **WHEN** an account exceeds the hourly export limit, with requests served by different instances
- **THEN** the request over the limit is refused with `429` and `Retry-After`

#### Scenario: A daily safety limit

- **WHEN** an account on any plan asks for its forty-first cover letter in a day
- **THEN** it is refused with `429` and `Retry-After`, no model is called, and nothing is drawn

#### Scenario: The limit is private

- **WHEN** a request is refused by a daily limit
- **THEN** the response says when to try again, and states neither the limit nor how many were used

#### Scenario: Many resumes in one day

- **WHEN** a Pro account with resumes left makes its fiftieth resume in a day, within the hourly limit
- **THEN** it is made

#### Scenario: The same resume written many times

- **WHEN** an account asks for its twenty-sixth rewrite in a day
- **THEN** it is refused with `429`, no model is called, and the resume it holds is unchanged

#### Scenario: Unlimited is never open

- **WHEN** a Pro account sends requests for any unlimited feature without stopping
- **THEN** each feature refuses it once its daily limit is reached, and no model is called past it

#### Scenario: A saved translation is not counted

- **WHEN** an account switches to a language already saved for the current content
- **THEN** the switch succeeds and no limit is counted

#### Scenario: Another account is unaffected

- **WHEN** one account is rate limited
- **THEN** another account's requests to the same route succeed

#### Scenario: An unavailable counter does not cause an outage

- **WHEN** the counter store cannot be reached
- **THEN** the request is served and the counter failure is reported

### Requirement: The service has a bounded footprint

The deployed function SHALL declare a maximum instance count, so that no traffic pattern can
scale the service beyond a known ceiling.

#### Scenario: The function declares its ceiling

- **WHEN** the function's deploy options are inspected
- **THEN** they declare a maximum instance count

### Requirement: Responses carry security headers

Every API response SHALL carry `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: no-referrer`, `Strict-Transport-Security`, and `Cache-Control: no-store`.

#### Scenario: A JSON response is hardened

- **WHEN** any route responds
- **THEN** the response carries each of those headers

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

### Requirement: Password accounts can be required to verify their email

When `CVGS_REQUIRE_VERIFIED_EMAIL=1`, the API SHALL refuse every request that creates or changes data (any method other than `GET`) from a password account whose email is not verified, with `403 { error: "email_unverified" }`. `PATCH /me` and `DELETE /me` SHALL be exempt, and reads SHALL be served, so the app still renders, and the person can still export their data or leave. Accounts signed in with Google SHALL NOT be affected. The web SHALL send a verification email at sign-up and, when configured, show a banner that can resend it and re-check it.

#### Scenario: Unverified account starts a run

- **WHEN** the flag is on and an unverified password account calls `POST /runs`
- **THEN** the response is 403 `email_unverified` and no allowance is drawn

#### Scenario: Unverified account can still leave

- **WHEN** the flag is on and an unverified password account calls `DELETE /me`
- **THEN** the deletion proceeds

### Requirement: A rejected request body is described one way

Every route that validates a JSON body SHALL answer an invalid one with `400` and
`{ error: 'invalid_request', issues }`, where each issue holds only the failing `path` (dot-joined)
and a `message`. The response SHALL NOT echo any part of the submitted body.

#### Scenario: A malformed body

- **WHEN** a client sends a body that fails the route's schema
- **THEN** the response is `400` with `error: 'invalid_request'` and issues of `{ path, message }`

#### Scenario: A body that is not JSON

- **WHEN** a client sends a body that cannot be parsed as JSON
- **THEN** the response is the same `400 invalid_request`, not a `500`

### Requirement: A failed read is not reported as missing data

A route SHALL NOT turn a failed store read into an answer that says the data does not exist. A read
the route cannot do without SHALL fail the request and be reported; a read it can do without SHALL be
reported and then degraded.

#### Scenario: The career profile cannot be read

- **WHEN** a cover letter is requested from a posting and the career profile read fails
- **THEN** the failure is reported and the response is a `500` with a reference, not
  `409 no_career_profile`
