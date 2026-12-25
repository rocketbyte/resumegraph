# resume-intake Specification

## Purpose

TBD - created by archiving change resume-ingestion. Update Purpose after archive.

## Requirements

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
  attributed to the wrong part of the resume

#### Scenario: A hostile target is discarded

- **WHEN** a PDF carries a link whose target is a `javascript:` or `data:` address
- **THEN** it is absent from `resume_text`, and extraction of the rest of the document succeeds

#### Scenario: A document with no links is unchanged

- **WHEN** a PDF carrying no link annotations is extracted
- **THEN** `resume_text` is exactly the text content, with nothing appended

### Requirement: Resume bytes and text are personal data

The uploaded bytes and the extracted `resume_text` SHALL be treated as personal data. The
bytes SHALL exist only in memory for the duration of the request and SHALL NOT be stored. The
text is retained only where a feature stores it (a run, the career record), under that
store's retention and deletion rules.

#### Scenario: Nothing of the upload outlives the request

- **WHEN** a resume is ingested
- **THEN** no object is written to the file store

### Requirement: Extraction preserves the document's lines

Text extracted from an uploaded PDF SHALL preserve the document's LINE structure: words drawn on
one line SHALL be returned on one line, and words drawn on different lines SHALL be returned on
different lines.

A line SHALL read left to right regardless of the order the producer emitted its words in, and a
page SHALL read top to bottom.

Words separated by a gap wide enough to read as a COLUMN — a right-aligned date beside a company,
a location beside a school — SHALL be separated more widely than words within a phrase, so that a
reader can tell two fields from one. That separation is a HINT and SHALL NOT be relied on as
structure by anything downstream.

Extraction SHALL NOT introduce a space inside a word that its producer happened to emit as two
runs.

#### Scenario: Separate lines stay separate

- **WHEN** a PDF drawing a name, a headline and a section heading on three lines is extracted
- **THEN** the three arrive on three lines

#### Scenario: A line reads left to right

- **WHEN** a PDF emits a right-aligned date before the company beside it
- **THEN** the extracted line reads the company first and the date after it

#### Scenario: A page reads top to bottom

- **WHEN** a PDF emits a lower line before an upper one
- **THEN** the extracted text carries the upper line first

#### Scenario: A column break is wider than a word space

- **WHEN** a line carries two fields separated by a wide gap
- **THEN** they are separated more widely than words within a phrase

#### Scenario: Jitter does not split a line

- **WHEN** words on one line sit on baselines a fraction apart
- **THEN** they are returned on one line

#### Scenario: A split run is not given a space

- **WHEN** a producer emits a label and its colon as two runs a hair apart
- **THEN** the extracted text carries no space between them

### Requirement: Structure loss is a defect of extraction, not of the reader

Every consumer of an uploaded resume — tailoring and importing alike — SHALL receive the same
line-preserving text, so that no consumer has to reconstruct a structure extraction discarded.

#### Scenario: Tailoring and importing read the same text

- **WHEN** the same PDF is uploaded for tailoring and for importing
- **THEN** both receive text with the document's lines preserved
