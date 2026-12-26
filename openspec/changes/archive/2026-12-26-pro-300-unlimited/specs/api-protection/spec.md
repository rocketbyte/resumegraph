# api-protection (delta)

## MODIFIED Requirements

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
