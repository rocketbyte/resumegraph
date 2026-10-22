## ADDED Requirements

### Requirement: The record's screen manages the evidence it holds

The Global resume screen SHALL list the evidence the record holds — each entry's question, its text,
its date, and the run it came from — beside the document, distinct from the document's own content.

Each entry SHALL be removable from that screen, through the record's versioned write.

The screen SHALL state that evidence is kept until deleted, and SHALL be where the settings control
points when it offers to show what has been captured.

An entry SHALL be presented as testimony rather than as resume content: nothing on this screen SHALL
suggest that an evidence entry appears in a document.

#### Scenario: Evidence is listed with the record

- **WHEN** the candidate opens their career record
- **THEN** the evidence it holds is listed with each entry's question, text, date and run

#### Scenario: An entry can be removed here

- **WHEN** the candidate removes an evidence entry from this screen
- **THEN** it is removed from the record, subject to the record's version check

#### Scenario: Evidence is not shown as document content

- **WHEN** the evidence list and the document are both displayed
- **THEN** the two are visually and structurally distinct, and no evidence entry appears in the
  rendered document
