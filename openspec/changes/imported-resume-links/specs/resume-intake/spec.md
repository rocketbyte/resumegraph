## MODIFIED Requirements

### Requirement: Resume intake accepts paste or upload and returns text

The API SHALL expose `POST /intake/resume` that accepts either pasted resume text or an uploaded
file (`text/plain` or `application/pdf`) supplied as base64, and SHALL return an extracted
`resume_text` together with a `resume_ref` identifying the stored original. Unsupported content
types SHALL be rejected at the boundary.

Extraction of a PDF SHALL recover the document's **link targets**, which are not part of its text
content, and SHALL carry them in `resume_text` so that every later stage reads the document the
candidate actually uploaded. A link whose target is not an `http`/`https` address SHALL be dropped
rather than repaired.

A recovered target SHALL be reproduced exactly as the document states it. The extractor SHALL NOT
resolve, follow, normalise or guess an address: an address the product invented is the same defect
as a role the writer invented.

#### Scenario: Pasted text is returned as resume_text

- **WHEN** `POST /intake/resume` is called with pasted text
- **THEN** it returns that text as `resume_text` and a `resume_ref`

#### Scenario: An uploaded PDF is extracted to text

- **WHEN** a base64 `application/pdf` upload is posted
- **THEN** the extractor produces `resume_text` and a `resume_ref` is returned

#### Scenario: Unsupported type is rejected

- **WHEN** an upload with an unsupported content type is posted
- **THEN** the API responds with a 4xx error and stores nothing

#### Scenario: A hyperlink survives extraction

- **WHEN** a PDF is uploaded in which the words "GitHub Profile" link to an https address
- **THEN** `resume_text` contains that address, so the writer can record it rather than omit it

#### Scenario: The linked words are named, not just the address

- **WHEN** a recovered link's rectangle covers text in the document
- **THEN** the extracted text states which words carried the link, so a bare address is never
  attributed to the wrong part of the résumé

#### Scenario: A hostile target is discarded

- **WHEN** a PDF carries a link whose target is a `javascript:` or `data:` address
- **THEN** it is absent from `resume_text`, and extraction of the rest of the document succeeds

#### Scenario: A document with no links is unchanged

- **WHEN** a PDF carrying no link annotations is extracted
- **THEN** `resume_text` is exactly the text content, with nothing appended
