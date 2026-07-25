## MODIFIED Requirements

### Requirement: Intake panel captures resume and job

The tailoring workspace SHALL accept the candidate's resume by **drag-and-drop or file browse**, or
by **selecting one of their previously provided resumes**, and the job description in an adjacent
field, and a _Continue_ action that submits them to start a run. The panel SHALL NOT offer a
paste-text field for the resume. Continue SHALL be disabled until both a resume — uploaded or
selected — and a job description are provided. The intake SHALL render inside the app shell as the
first step of the staged workspace, not as a standalone screen.

The list of previously provided resumes SHALL show at most the **three most recent**, identified by
their document name, SHALL allow **exactly one** to be selected, and SHALL be omitted entirely when
the candidate has none or when it cannot be loaded — uploading remains available either way.
Selecting a resume and providing a file SHALL be mutually exclusive, so the submitted resume is
never ambiguous.

#### Scenario: Continue is gated on both inputs

- **WHEN** either the resume or the job description is missing
- **THEN** the Continue action is disabled

#### Scenario: Resume can be provided by drop or browse

- **WHEN** the candidate drops a file or browses to a file
- **THEN** the resume input is accepted and shown as provided

#### Scenario: At most three previous resumes are offered

- **WHEN** the candidate has previously provided more than three resumes
- **THEN** only the three most recent are offered for selection, newest first

#### Scenario: Selecting a previous resume satisfies the resume input

- **WHEN** the candidate selects one of their previous resumes and provides a job description
- **THEN** Continue is enabled and starts a run from that resume without re-uploading it

#### Scenario: A file and a selection are mutually exclusive

- **WHEN** the candidate selects a previous resume after choosing a file, or chooses a file after
  selecting a previous resume
- **THEN** the earlier input is cleared, leaving exactly one resume provided

#### Scenario: The list is absent when there is nothing to offer

- **WHEN** the candidate has no previously provided resumes, or the list fails to load
- **THEN** no selection list is shown and the resume can still be uploaded

#### Scenario: Continue starts a run

- **WHEN** both inputs are provided and Continue is activated
- **THEN** the app submits intake and creates a run, advancing to the interview step
