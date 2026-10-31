# skills-assessments — Delta

## ADDED Requirements

### Requirement: Assessments draw on the plan allowance

Grading SHALL draw on the `assessment` allowance of the account's plan (`usage-metering`). Preparing
SHALL draw nothing and SHALL be refused with `402` and `quota_exceeded` when the allowance is spent.
Grading with no allowance left SHALL be refused the same way. Each SHALL remain rate limited per
account on every plan. An abandoned paper SHALL cost nothing.

#### Scenario: Preparing is rate limited

- **WHEN** an account prepares papers past its rate limit
- **THEN** it is refused with `429` and `Retry-After`, and no allowance is drawn

#### Scenario: Nothing left to take

- **WHEN** a free account with no assessments left presses Start
- **THEN** no questions are requested from the service and the app offers Pro

#### Scenario: An abandoned paper

- **WHEN** an account starts a paper and leaves without finishing
- **THEN** its allowance is unchanged
