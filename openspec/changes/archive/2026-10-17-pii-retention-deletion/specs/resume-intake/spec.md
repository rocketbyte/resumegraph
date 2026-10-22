# resume-intake

## MODIFIED Requirements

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

- **WHEN** a resume is ingested
- **THEN** no object is written to the file store

## REMOVED Requirements

### Requirement: Original upload is stored owner-scoped and private

**Reason**: Nothing reads the stored original, so data minimisation requires it not be kept
(`data-retention`, "Uploaded originals are not retained").

**Migration**: The committed bucket lifecycle deletes the objects already under `resumes/`
within a day of being applied. `resume_ref` is removed from the response, and no client read
it.
