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

Work a plan may include without a monthly limit SHALL also have a daily limit per account: 60 cover
letters, 60 translations, 60 career profile additions and 30 graded assessments. The refusal SHALL
come before anything is reserved, and SHALL NOT be reported as a spent allowance.

If the counter store is unavailable the request SHALL proceed and the failure SHALL be reported.

#### Scenario: The limit is enforced across instances

- **WHEN** an account exceeds the hourly export limit, with requests served by different instances
- **THEN** the request over the limit is refused with `429` and `Retry-After`

#### Scenario: A daily safety limit

- **WHEN** an account on any plan asks for its sixty-first cover letter in a day
- **THEN** it is refused with `429` and `Retry-After`, no model is called, and nothing is drawn

#### Scenario: A saved translation is not counted

- **WHEN** an account switches to a language already saved for the current content
- **THEN** the switch succeeds and no limit is counted

#### Scenario: Another account is unaffected

- **WHEN** one account is rate limited
- **THEN** another account's requests to the same route succeed

#### Scenario: An unavailable counter does not cause an outage

- **WHEN** the counter store cannot be reached
- **THEN** the request is served and the counter failure is reported
