# failure-audit Specification

## Purpose

TBD - created by archiving change process-failure-audit. Update Purpose after archive.

## Requirements

### Requirement: Every failed process leaves an audit record

The system SHALL record every failure it reports for a process — a run's analysis, rewrite or
import, a cover letter's generation, a career profile source addition, an upload's extraction, a
PDF export, and a payment webhook — with the account it belongs to, the process and step, the subject it
concerns, the error class and code, the attempt number, the error report's reference, when it
happened, and how it can be retried: by the server from stored inputs, by the app re-sending its
input, or by the provider redelivering it. A failure SHALL NOT be reported without being recorded.

#### Scenario: A failed analysis is recorded

- **WHEN** a run's analysis fails
- **THEN** a record names the account, `run.analyze`, the run, the error class, attempt 1, the
  error report's reference, and retry by the server

#### Scenario: Repeated failures are counted

- **WHEN** the same run's rewrite fails a second time
- **THEN** the new record's attempt number is 2

#### Scenario: Recording never hides the failure

- **WHEN** the audit record cannot be written
- **THEN** the original failure is still reported and answered as before, and the recording
  failure is reported too

### Requirement: Audit records hold no personal content and expire

An audit record SHALL contain only identifiers, codes, counts and timestamps — never resume text,
answers, a posting, model output or an error message. Records SHALL expire 30 days after they are
created and SHALL be keyed by account so they are deleted with it. An expired record SHALL NOT be
read as open.

#### Scenario: A record carries no content

- **WHEN** a rewrite fails with an error whose message quotes the candidate's text
- **THEN** the record carries the error's class and code and not its message

#### Scenario: An expired record is ignored

- **WHEN** a record is past its expiry but not yet deleted
- **THEN** it is not reported as the run's failure

### Requirement: A failed run can be retried from the step that failed

`POST /runs/:id/retry` SHALL re-run a failed run from the step that failed, using only what the run
stores. A failed analysis SHALL be analyzed again, drawing the allowance as a first attempt would;
a failed rewrite SHALL be rewritten with every stored answer, drawing no allowance. A run that has
not failed SHALL be refused with `409`. When the retried step succeeds, the run's open failure
records for it SHALL be marked resolved. The run view SHALL say which step a failed run failed at
and the error report's reference.

#### Scenario: A failed rewrite is retried without asking again

- **WHEN** the candidate retries a run whose rewrite failed
- **THEN** the rewrite runs with the answers the run already holds, no allowance is drawn, and the
  run ends `done`

#### Scenario: A failed analysis is retried

- **WHEN** the candidate retries a run whose analysis failed
- **THEN** the analysis runs again from the stored resume and posting and the run awaits answers

#### Scenario: A run that has not failed is refused

- **WHEN** a retry is requested for a run that is `done`
- **THEN** the API answers `409` and nothing runs

#### Scenario: A successful retry resolves the record

- **WHEN** a retried rewrite succeeds
- **THEN** the run's open `run.write` records are marked resolved

### Requirement: The app offers a way to retry every failure

A failed run in the library SHALL offer "Try again", which resumes from the failed step without
asking the candidate for anything they already gave. A failed cover letter, import or export SHALL
offer "Try again" that re-sends the same input. Where a failure has a report reference, the app
SHALL show it so the candidate can quote it.

#### Scenario: A failed run is retried from the library

- **WHEN** the candidate chooses "Try again" on a failed run in the library
- **THEN** the run resumes from its failed step and the candidate is not asked to answer again

#### Scenario: A failed export is retried

- **WHEN** a PDF export fails and the candidate chooses "Try again"
- **THEN** the same export is requested again

### Requirement: A failed follow-up is retried with the answers already typed

When the rewrite of a finished resume fails, the app SHALL say that the resume has not changed and offer "Try again", which sends the answers the candidate already typed. When the earlier attempt had in fact succeeded, it SHALL open the resume without rewriting it again.

#### Scenario: A failed follow-up is retried

- **WHEN** the rewrite of a finished resume fails and the candidate chooses "Try again"
- **THEN** the answers they typed are sent again and no question is asked twice

#### Scenario: Only the connection was lost

- **WHEN** the connection drops during a follow-up, the rewrite finishes on the server, and the candidate chooses "Try again"
- **THEN** the rewritten resume opens and no second rewrite is started
