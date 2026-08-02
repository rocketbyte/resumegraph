# job-intake Specification

## Purpose

TBD - created by archiving change resume-ingestion. Update Purpose after archive.

## Requirements

### Requirement: Job intake validates and normalizes the job text

The API SHALL expose `POST /intake/job` that validates a non-empty job description text and
returns the normalized `job_text` for use in `POST /runs`. Empty or missing job text SHALL be
rejected at the boundary.

#### Scenario: Valid job text is returned normalized

- **WHEN** `POST /intake/job` is called with a non-empty job description
- **THEN** it returns the normalized `job_text`

#### Scenario: Empty job text is rejected

- **WHEN** `POST /intake/job` is called with empty job text
- **THEN** the API responds with a 4xx validation error
