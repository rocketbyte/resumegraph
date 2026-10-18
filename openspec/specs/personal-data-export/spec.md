# personal-data-export Specification

## Purpose

TBD - created by archiving change pii-retention-deletion. Update Purpose after archive.

## Requirements

### Requirement: The owner can download everything held about them

The API SHALL expose `GET /me/export`, returning one JSON document as an attachment. The
document SHALL conform to a versioned schema in `libs/core`, and SHALL contain:

- the account profile;
- every run in full (résumé text, posting, answers, result, presentation, name, dates);
- every cover letter in full;
- the career record;
- the current usage;
- the subscription;
- the purchases;
- the retention schedule that applies to each.

The response SHALL NOT be cached and SHALL NOT be stored.

#### Scenario: The export contains the documents in full

- **WHEN** an account with two runs and a cover letter calls `GET /me/export`
- **THEN** the body validates against the export schema and holds both runs' résumé text and
  answers and the letter's text

#### Scenario: Another account's data is never included

- **WHEN** two accounts exist and one requests its export
- **THEN** the document contains no record owned by the other

#### Scenario: The export is not cached

- **WHEN** the response is inspected
- **THEN** it carries `Cache-Control: no-store` and a `Content-Disposition: attachment`
  filename

### Requirement: The export is rate limited

`GET /me/export` SHALL be rate limited per account as `data_export` work.

#### Scenario: Repeated exports are refused past the limit

- **WHEN** an account exceeds its hourly `data_export` limit
- **THEN** the response is 429 with `Retry-After`

### Requirement: The app offers the export

The Preferences danger zone and the deletion dialog SHALL offer "Download your data", which
saves the export as a file.

#### Scenario: Downloading from Preferences

- **WHEN** the person presses "Download your data"
- **THEN** the app requests `GET /me/export` and saves the response as a `.json` file
