## ADDED Requirements

### Requirement: Creating a run takes a job and, optionally, a source

The create-run request SHALL require the job description and SHALL NOT require a résumé.

It SHALL accept an optional **source** naming what to ground the run on: the candidate's career
record, or a supplied document. An absent source SHALL mean the career record.

When the source is the career record and the caller has none, or has one with no content, the
request SHALL be refused with a distinguishable response, and **no model SHALL be called and no
allowance consumed**.

For a **deprecation window**, a request carrying a résumé in the previous request shape SHALL be
accepted and treated as a supplied document, so that a client loaded before the change is deployed
continues to work mid-flow.

#### Scenario: A job alone starts a run

- **WHEN** a run is created with a job description and no source
- **THEN** it is grounded on the caller's career record

#### Scenario: A supplied document overrides the record

- **WHEN** a run is created naming a supplied document as its source
- **THEN** it is grounded on that document and the career record is unchanged

#### Scenario: No record is refused cheaply

- **WHEN** a run is created against a career record that does not exist or holds no content
- **THEN** the request is refused, no model is called, and no allowance is consumed

#### Scenario: The previous request shape still works

- **WHEN** a request arrives in the shape used before this change
- **THEN** it is accepted and treated as a supplied document

### Requirement: A run records what it was grounded on, permanently

A run SHALL record the **source** it was grounded on. When that source was the career record, it
SHALL also record the **version** of the record used.

A run SHALL retain the **grounding text itself** as a snapshot, so that what it was written from
remains answerable after the record has changed and regardless of whether that version could still
be reconstructed.

Editing the career record SHALL NOT change any existing run, its result, or its stored grounding.

A run created before this change SHALL remain readable, its absent source understood as the document
supplied with its request.

#### Scenario: The source is recorded

- **WHEN** a run is read
- **THEN** it reports what it was grounded on, and the record's version when that is what it used

#### Scenario: Editing the record does not rewrite history

- **WHEN** the candidate edits their career record after a run has finished
- **THEN** that run's stored grounding, its result, and its reported source version are unchanged

#### Scenario: Older runs stay readable

- **WHEN** a run created before this change is read
- **THEN** it is returned successfully with no source recorded
