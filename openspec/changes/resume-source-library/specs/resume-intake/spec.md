## MODIFIED Requirements

### Requirement: Resume intake accepts paste or upload and returns text

The API SHALL expose `POST /intake/resume` that accepts pasted resume text, an uploaded file
(`text/plain` or `application/pdf`) supplied as base64, **or the identifier of a source resume the
caller has previously provided**, and SHALL return an extracted `resume_text` together with a
`resume_ref` identifying the stored original **and a `resume_id` identifying the source entry**.
Unsupported content types SHALL be rejected at the boundary. Resolving a source identifier SHALL
NOT call a model, SHALL NOT store a second copy of the document, and SHALL NOT record a second
source entry; it SHALL be refused as not found when the identifier is unknown, belongs to another
user, or its stored original no longer exists.

#### Scenario: Pasted text is returned as resume_text

- **WHEN** `POST /intake/resume` is called with pasted text
- **THEN** it returns that text as `resume_text`, a `resume_ref`, and a `resume_id`

#### Scenario: An uploaded PDF is extracted to text

- **WHEN** a base64 `application/pdf` upload is posted
- **THEN** the extractor produces `resume_text`, and a `resume_ref` and `resume_id` are returned

#### Scenario: A previously provided resume is reused by identifier

- **WHEN** `POST /intake/resume` is called with the identifier of one of the caller's source
  resumes
- **THEN** it returns the resume text of that stored original, with the original's existing
  `resume_ref`, storing no new copy and recording no new source entry

#### Scenario: An identifier owned by another user is refused

- **WHEN** the identifier names a source resume belonging to a different user
- **THEN** the API responds 404, indistinguishably from an identifier that does not exist

#### Scenario: Unsupported type is rejected

- **WHEN** an upload with an unsupported content type is posted
- **THEN** the API responds with a 4xx error and stores nothing
