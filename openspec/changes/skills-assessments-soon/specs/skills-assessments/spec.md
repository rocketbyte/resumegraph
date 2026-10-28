# skills-assessments — Delta

## ADDED Requirements

### Requirement: The Assessments section announces skills tests

The web application SHALL list Assessments as the last row of the sidebar's Workspace group,
marked "Soon", linking to `/assessments`. That page SHALL say that skills tests (aptitude,
technical and personality) are coming, SHALL carry the same "Soon" marker, and SHALL collect
nothing.

#### Scenario: Opening Assessments

- **WHEN** a signed-in candidate chooses Assessments in the sidebar
- **THEN** the Assessments page opens, marked Soon, explaining that skills tests are coming, and
  the Assessments row is the current page

#### Scenario: A screen reader on the row

- **WHEN** assistive technology reads the Assessments row
- **THEN** it announces the row as Assessments, Soon
