# runs-api — Delta

## ADDED Requirements

### Requirement: A run carries the name its owner gave it

A run record SHALL carry an optional `name`: candidate-authored text titling the document. The run
listing and the single-run response SHALL both project it, and the single-run response SHALL also
carry the document's creation date, so that every surface deriving a title from that date derives
the same one. The field SHALL be optional in both, so
a run stored before the field existed, and a client that predates it, parse unchanged — and an
absent name SHALL mean the document is titled by what its origin already implies, never that the
document is untitled data.

A run's `name` SHALL NOT replace `target_role` or `job`: a renamed tailored run SHALL still report
the posting it was written against.

#### Scenario: A named run reports its name

- **WHEN** an owner lists runs or fetches one that has been named
- **THEN** the response carries that name

#### Scenario: A run stored before the field parses unchanged

- **WHEN** a run with no stored name is listed or fetched
- **THEN** the response omits the name and is otherwise unchanged

#### Scenario: The single-run response carries the creation date

- **WHEN** an owner fetches one of their runs
- **THEN** the response carries when the document was created, so a screen deriving a title from
  that date cannot disagree with the library about what the document is called

#### Scenario: A rename leaves the posting alone

- **WHEN** a run tailored to a posting is renamed
- **THEN** its target role and job summary are unchanged

### Requirement: Storing a name is owner-scoped, validated, and unmetered

An endpoint SHALL accept a new name for a single run. It SHALL reject an unauthenticated caller,
SHALL reject a caller who does not own the run, and SHALL NOT reveal whether a run it does not own
exists. The name SHALL be validated against the domain schema — trimmed, length-bounded, free of
control characters — and an invalid name SHALL be rejected without partially writing the run. An
empty name SHALL clear the stored name. The endpoint SHALL NOT consume any usage allowance and
SHALL NOT call a model. It SHALL write only the name, never a field the pipeline owns.

#### Scenario: An owner names their run

- **WHEN** the owner submits a valid name for their run
- **THEN** the name is stored and the run's other fields are unchanged

#### Scenario: A non-owner is refused

- **WHEN** a signed-in caller submits a name for a run they do not own
- **THEN** the request is refused and the response does not disclose that the run exists

#### Scenario: An over-long name is refused

- **WHEN** a caller submits a name longer than the permitted length
- **THEN** the request is refused and no part of the run is written

#### Scenario: An empty name clears the stored name

- **WHEN** the owner submits an empty name
- **THEN** the stored name is cleared and the document is titled by its derived title

#### Scenario: Naming is unmetered

- **WHEN** a run is named
- **THEN** no usage is metered and no model is called

### Requirement: A run started from a blank page is a named document

A run minted from the blank page SHALL be a document the candidate can title, on the same terms as
one tailored to a posting, without being asked for a name before the document exists. Minting SHALL
remain a single action that consumes no usage allowance.

#### Scenario: Minting stays one action

- **WHEN** a candidate starts a document from a blank page
- **THEN** the document is created and opened without a name being requested first
- **AND** no usage allowance is consumed

#### Scenario: A blank document can be named afterwards

- **WHEN** the owner names a document that was started from a blank page
- **THEN** the name is stored for it

### Requirement: Name telemetry records no name

Tracing a naming request SHALL record the run identifier and the outcome, and SHALL NOT record the
name. No span attribute, log line, or error report SHALL carry candidate-authored name text.

#### Scenario: A traced rename carries no name

- **WHEN** a naming request is traced
- **THEN** the recorded attributes carry the run id and outcome but no name text

#### Scenario: A rejected name is not echoed into telemetry

- **WHEN** a naming request is refused for an invalid name
- **THEN** the error recorded carries no part of the submitted name
