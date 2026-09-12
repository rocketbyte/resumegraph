# runs-api — Delta

## ADDED Requirements

### Requirement: A document can be created from an existing résumé

The API SHALL expose a way to create a document for the authenticated owner from the text of a
résumé they already have, producing a document whose fields are populated from that résumé rather
than empty.

The created document SHALL be attributed to the caller, SHALL be finished on creation — there is no
pipeline left to run — and SHALL be reachable by every operation an existing document supports.

The request SHALL be rejected when it carries no résumé text.

#### Scenario: An owner creates a document from their résumé

- **WHEN** an owner submits the text of a résumé
- **THEN** a document is created for them, carrying the name, contact, experience, education and
  skills that text states

#### Scenario: The new document is complete on creation

- **WHEN** a document is created from a résumé
- **THEN** it is reported as finished, and opening it returns the populated résumé

#### Scenario: Empty text is refused

- **WHEN** the request carries no résumé text
- **THEN** it is rejected and no document is created

#### Scenario: An unauthenticated caller is refused

- **WHEN** an unauthenticated caller attempts to create a document from a résumé
- **THEN** the request is refused and no document is created

### Requirement: An imported document is transcribed, never written

The structured résumé SHALL be a TRANSCRIPTION of the submitted text. The import SHALL NOT rewrite,
improve, summarize or extend what the document says, and SHALL NOT add an employer, a date, a
bullet, a skill or a metric the text does not contain.

The document SHALL carry **no account of changes and no list of unevidenced requirements**: both
describe work a writer did, and no writer runs on this path.

The document SHALL be recorded as having come from a blank page rather than from a posting — it was
written for no job, so it SHALL carry no job specification, no gap report and no match score.

#### Scenario: The import reports no changes

- **WHEN** a document created from a résumé is read back
- **THEN** it reports no changes made and no unevidenced requirements

#### Scenario: The import is not a tailored document

- **WHEN** a document created from a résumé is read back
- **THEN** it carries no posting, no match score and no requirement coverage

### Requirement: Importing a résumé is metered before the model is called

Creating a document from a résumé SHALL consume one unit of the allowance that governs extracting a
document the candidate supplies — the same allowance that folding a document into the career record
consumes.

The allowance SHALL be reserved **before** any model call, and a caller whose allowance is spent
SHALL be refused without a model being called and without a document being created. When the model
call fails, the reservation SHALL be released, so a failed import does not cost the candidate.

The tailoring allowance SHALL be unaffected: exhausting imports SHALL leave the number of tailored
résumés a plan advertises untouched.

#### Scenario: An import consumes one unit of the extraction allowance

- **WHEN** an owner imports a résumé successfully
- **THEN** one unit of that allowance is consumed

#### Scenario: A spent allowance refuses before spending anything

- **WHEN** an owner whose extraction allowance is spent attempts an import
- **THEN** the request is refused, no model is called, and no document is created

#### Scenario: A failed extraction costs nothing

- **WHEN** the model call fails during an import
- **THEN** the reservation is released and the allowance is unchanged

#### Scenario: Imports do not consume the tailoring allowance

- **WHEN** an owner imports a résumé
- **THEN** the number of tailored résumés remaining to them is unchanged

### Requirement: Import telemetry records no résumé

Tracing an import SHALL record the run identifier, the outcome and counts only. No span attribute,
log line or error report SHALL carry a name, an employer, a job title, a bullet, or any part of the
résumé text.

#### Scenario: A traced import carries no résumé content

- **WHEN** an import is traced
- **THEN** the recorded attributes carry the run id, the outcome and counts, and no résumé content
