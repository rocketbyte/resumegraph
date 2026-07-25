## MODIFIED Requirements

### Requirement: Intake panel captures resume and job

The tailoring workspace SHALL accept the candidate's resume by **drag-and-drop or file browse**
(with a paste-text fallback) and the job description in an adjacent field, and a _Continue_ action
that submits them to start a run. Continue SHALL be disabled until both a resume and a job
description are provided. The intake SHALL render inside the app shell as the first step of the
staged workspace, not as a standalone screen.

#### Scenario: Continue is gated on both inputs

- **WHEN** either the resume or the job description is empty
- **THEN** the Continue action is disabled

#### Scenario: Resume can be provided by drop, browse, or paste

- **WHEN** the candidate drops a file, browses to a file, or pastes resume text
- **THEN** the resume input is accepted and shown as provided

#### Scenario: Continue starts a run

- **WHEN** both inputs are provided and Continue is activated
- **THEN** the app submits intake and creates a run, advancing to the interview step

### Requirement: Structured resume is rendered with the audit

The review step SHALL render the `ResumeObject` as a **polished, ATS-ready document** (single
column, clear section order, quantified bullets per the knowledge base), SHALL surface the
`changes` made and any `still_missing` items, and SHALL show the match score and target role. It
SHALL provide an affordance to take the finished resume away — at minimum copying it as
ATS-paste-safe plain text or markdown.

#### Scenario: Review shows an ATS-ready resume with the audit

- **WHEN** a `TailoredResume` with `still_missing` is rendered
- **THEN** the resume renders as a single-column ATS-ready document and the `changes` and
  `still_missing` items are both shown

#### Scenario: Finished resume can be taken away

- **WHEN** the review step is showing a tailored resume
- **THEN** the user can copy it in an ATS-paste-safe text form

### Requirement: The app reflects live authentication state

Authentication chrome (sign-in when signed out, sign-out when signed in) SHALL be provided by the
application shell, not by the tailoring surface. The tailoring workspace SHALL render within the
authenticated shell and SHALL NOT present its own header sign-in/out control; when an owner-scoped
request returns 401, the workspace SHALL surface a signed-out condition that the shell resolves to
the entry experience.

#### Scenario: Tailoring workspace shows no own auth control

- **WHEN** the tailoring workspace renders inside the signed-in shell
- **THEN** it presents no separate sign-in/out control of its own

#### Scenario: A 401 in the workspace returns to entry

- **WHEN** an owner-scoped request from the workspace returns 401
- **THEN** the app returns the user to the signed-out entry experience

## ADDED Requirements

### Requirement: Tailoring is a staged, guided workspace

The tailoring workspace SHALL present the run as an explicit sequence of stages — Upload, then
Interview, then Review — with a visible indicator of the current stage that follows the run's
progress, and SHALL show branded progress while the posting/resume is analyzed and while the
writer streams.

#### Scenario: Stage indicator follows the run

- **WHEN** the run advances from intake to interview to review
- **THEN** the stage indicator reflects the current stage at each transition

#### Scenario: Progress is shown during analysis and writing

- **WHEN** the run is analyzing or the writer is streaming
- **THEN** the workspace shows a branded progress state rather than a raw stream dump
