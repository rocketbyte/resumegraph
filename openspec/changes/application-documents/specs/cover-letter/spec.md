# cover-letter — Delta

## ADDED Requirements

### Requirement: A letter is linked where its resume is

A cover letter generated from a run SHALL be linked, once stored, to every application that links
that run; a failure to link SHALL be reported and SHALL NOT fail the letter. Deleting a letter SHALL
remove it from every application. A letter card linked to an application SHALL show the same
company-and-stage chip as a library card.

#### Scenario: Writing a letter for a tracked resume

- **WHEN** the owner writes a letter from a run linked to the Acme application
- **THEN** the Acme application links the letter

#### Scenario: Deleting a linked letter

- **WHEN** the owner deletes a letter linked to an application
- **THEN** the application no longer links it
