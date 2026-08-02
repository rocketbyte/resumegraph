# resume-intake Specification

## Purpose

TBD - created by archiving change resume-ingestion. Update Purpose after archive.

## Requirements

### Requirement: Resume intake accepts paste or upload and returns text

The API SHALL expose `POST /intake/resume` that accepts either pasted resume text or an uploaded
file (`text/plain` or `application/pdf`) supplied as base64, and SHALL return an extracted
`resume_text` together with a `resume_ref` identifying the stored original. Unsupported content
types SHALL be rejected at the boundary.

#### Scenario: Pasted text is returned as resume_text

- **WHEN** `POST /intake/resume` is called with pasted text
- **THEN** it returns that text as `resume_text` and a `resume_ref`

#### Scenario: An uploaded PDF is extracted to text

- **WHEN** a base64 `application/pdf` upload is posted
- **THEN** the extractor produces `resume_text` and a `resume_ref` is returned

#### Scenario: Unsupported type is rejected

- **WHEN** an upload with an unsupported content type is posted
- **THEN** the API responds with a 4xx error and stores nothing

### Requirement: Original upload is stored owner-scoped and private

The API SHALL store the original uploaded bytes via the `ResumeFileStore` under an owner-scoped
key, and the stored original SHALL NOT be world-readable. The `resume_ref` returned SHALL
reference that stored original.

#### Scenario: Original is written under the owner's key

- **WHEN** a resume is ingested for a user
- **THEN** the original bytes are stored under a key scoped to that user's id

#### Scenario: Blobs are not publicly readable

- **WHEN** the storage rules are inspected
- **THEN** direct client read of stored resume blobs is denied (server-mediated only)

### Requirement: Resume bytes and text are personal data

The ingested original bytes and extracted `resume_text` SHALL be treated as personal data:
private, owner-scoped, and subject to the retention and deletion path. The intake SHALL not
expose another user's stored resume.

#### Scenario: Cross-user retrieval is refused

- **WHEN** a user requests a `resume_ref` owned by another user
- **THEN** the stored original is not returned
