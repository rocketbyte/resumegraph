# runs-api

## ADDED Requirements

### Requirement: A resume written from the career record keeps the record

A run created without a supplied document SHALL be marked as written from the career record. When its resume is written, it SHALL fill the contact details and links the writer left out from the record. It SHALL also carry the record's candidate-only sections and renamed headings as editable additions in the run's first presentation. Tailored content SHALL stay as written.

#### Scenario: The phone, links and languages survive

- **WHEN** a resume is written from a record holding a phone, a link and a language, and the writer drops the phone and the link
- **THEN** the stored resume holds the phone and the link, and its presentation adds the language

#### Scenario: A supplied document is left alone

- **WHEN** a resume is written from a document the person supplied
- **THEN** nothing is carried from the record
