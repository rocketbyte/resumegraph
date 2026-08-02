## ADDED Requirements

### Requirement: Intake panel captures resume and job

The SPA SHALL present an intake panel that accepts the candidate's resume (paste or file upload)
and the job description, and a _Continue_ action that submits them to start a run. Continue SHALL
be disabled until both a resume and a job description are provided.

#### Scenario: Continue is gated on both inputs

- **WHEN** either the resume or the job description is empty
- **THEN** the Continue action is disabled

#### Scenario: Continue starts a run

- **WHEN** both inputs are provided and Continue is activated
- **THEN** the app submits intake and creates a run, moving to the interview

### Requirement: Interview is presented one question at a time

The SPA SHALL present the run's questions **one at a time**, each with a free-text answer field,
advancing to the next only after the current one is answered, and SHALL submit all collected
answers together when the last question is answered.

#### Scenario: Questions advance sequentially

- **WHEN** the candidate answers the current question and advances
- **THEN** the next unanswered question is shown until none remain

#### Scenario: All answers are submitted as one batch

- **WHEN** the last question is answered
- **THEN** the app submits the full set of answers to the answers endpoint

### Requirement: Writer output is streamed to the review step

The SPA SHALL consume the streamed writer output, showing progress while it generates, and SHALL
render the final structured resume when the terminal result arrives.

#### Scenario: Progress then final resume

- **WHEN** the answers are submitted and the stream runs
- **THEN** the UI shows generating progress and then renders the returned `TailoredResume`

### Requirement: Structured resume is rendered with the audit

The review step SHALL render the `ResumeObject` (summary, skills, experience, education) and
SHALL surface the `changes` made and any `still_missing` items, so the candidate sees what was
tailored and what remains ungrounded.

#### Scenario: Review shows resume and still_missing

- **WHEN** a `TailoredResume` with `still_missing` is rendered
- **THEN** the resume content and the `still_missing` items are both shown

### Requirement: API calls carry the auth token and reuse core types

The SPA's API client SHALL attach the caller's identity (`Authorization: Bearer <idToken>` in
production, the dev owner in dev-auth) to every request, and SHALL type requests/responses with
the `@cvgs/core` contract schemas rather than re-declaring them.

#### Scenario: Requests are authenticated

- **WHEN** the client calls the API
- **THEN** it includes the caller's identity header

#### Scenario: A 401 surfaces as signed-out

- **WHEN** the API returns 401
- **THEN** the app presents a signed-out state rather than proceeding
