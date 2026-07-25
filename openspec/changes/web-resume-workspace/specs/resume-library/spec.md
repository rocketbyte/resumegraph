## ADDED Requirements

### Requirement: Resumes section lists the user's saved tailored resumes

The Resumes section SHALL list the signed-in user's tailored resumes, most recent first, showing
per entry a target role, a match-score indicator, a created date, and status. The list SHALL be
scoped to the caller and SHALL be sourced from summary data that does not include resume text or
interview answers.

#### Scenario: Saved resumes are listed newest first

- **WHEN** a signed-in user with prior runs opens the Resumes section
- **THEN** their tailored resumes are listed most recent first with role, match score, date, and
  status

#### Scenario: The list is summary-only

- **WHEN** the Resumes list renders
- **THEN** it uses summary fields only and does not display resume text or interview answers

### Requirement: Opening a saved resume shows its review

Selecting an entry in the Resumes section SHALL open that run's review, fetching the full run for
that specific resume only.

#### Scenario: Selecting an entry opens its review

- **WHEN** the user selects a listed resume
- **THEN** the app opens that run's review, fetching that run's full detail

### Requirement: Resumes section offers starting a new tailoring

The Resumes section SHALL provide a clear action to start a new tailoring, and SHALL show a
guiding empty state when the user has no saved resumes yet.

#### Scenario: New tailoring can be started

- **WHEN** the user activates the start-new action
- **THEN** the tailoring workspace opens at the Upload step

#### Scenario: Empty state guides first-time users

- **WHEN** the user has no saved resumes
- **THEN** the section shows a guiding empty state that leads into a first tailoring
