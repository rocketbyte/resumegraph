# resume-intake Specification

## Purpose

TBD - created by archiving change resume-ingestion. Update Purpose after archive.

## Requirements

### Requirement: Resume intake accepts paste or upload and returns text

The API SHALL expose `POST /intake/resume` that accepts either pasted resume text or an uploaded
file (`text/plain` or `application/pdf`) supplied as base64, and SHALL return the extracted
`resume_text`. Unsupported content types SHALL be rejected at the boundary.

#### Scenario: Pasted text is returned as resume_text

- **WHEN** `POST /intake/resume` is called with pasted text
- **THEN** it returns that text as `resume_text`

#### Scenario: An uploaded PDF is extracted to text

- **WHEN** a base64 `application/pdf` upload is posted
- **THEN** the extractor produces `resume_text`

#### Scenario: Unsupported type is rejected

- **WHEN** an upload with an unsupported content type is posted
- **THEN** the API responds with a 4xx error and stores nothing

### Requirement: Resume bytes and text are personal data

The uploaded bytes and the extracted `resume_text` SHALL be treated as personal data. The
bytes SHALL exist only in memory for the duration of the request and SHALL NOT be stored. The
text is retained only where a feature stores it (a run, the career record), under that
store's retention and deletion rules.

#### Scenario: Nothing of the upload outlives the request

- **WHEN** a résumé is ingested
- **THEN** no object is written to the file store
