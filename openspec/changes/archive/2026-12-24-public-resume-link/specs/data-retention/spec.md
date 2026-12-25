## MODIFIED Requirements

### Requirement: Deleting a document deletes what was rendered from it

Rendered artifacts SHALL be stored under their subject (`exports/{owner}/{subject}/…`).
Deleting a run SHALL delete the artifacts rendered from it and from each of its cover
letters, and SHALL delete the run's shared copy (`shared_resumes`), so its link stops working.
Deleting a cover letter SHALL delete the artifacts rendered from it.

#### Scenario: A run's PDFs go with it

- **WHEN** the owner exports a run as PDF and then deletes the run
- **THEN** no object remains under `exports/{owner}/{run_id}/`

#### Scenario: A letter's PDFs go with it

- **WHEN** the owner deletes a cover letter that was exported
- **THEN** no object remains under `exports/{owner}/{letter_id}/`

#### Scenario: A run's shared copy goes with it

- **WHEN** the owner shares a run as a link and then deletes the run
- **THEN** no `shared_resumes` document remains for that run
- **AND** the link answers that it is no longer available
