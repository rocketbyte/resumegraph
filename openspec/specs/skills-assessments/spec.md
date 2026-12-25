# skills-assessments Specification

## Purpose

TBD - created by archiving change skills-assessments-soon. Update Purpose after archive.

## Requirements

### Requirement: The Assessments section announces skills tests

The web application SHALL list Assessments as the last row of the sidebar's Workspace group,
marked "Soon", linking to `/assessments`. That page SHALL say that skills tests (aptitude,
technical and personality) are coming, SHALL carry the same "Soon" marker, and SHALL collect
nothing.

#### Scenario: Opening Assessments

- **WHEN** a signed-in candidate chooses Assessments in the sidebar
- **THEN** the Assessments page opens, marked Soon, explaining that skills tests are coming, and
  the Assessments row is the current page

#### Scenario: A screen reader on the row

- **WHEN** assistive technology reads the Assessments row
- **THEN** it announces the row as Assessments, Soon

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
