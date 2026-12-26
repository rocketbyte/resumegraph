# tailoring-ux Specification

## Purpose

TBD - created by archiving change web-tailoring-flow. Update Purpose after archive.

## Requirements

### Requirement: Intake panel captures resume and job

The tailoring workspace SHALL accept the candidate's resume by **drag-and-drop or file browse**, or
by **selecting one of their previously tailored resumes**, and the job description in an adjacent
field, and a _Continue_ action that submits them to start a run. The panel SHALL NOT offer a
paste-text field for the resume. Continue SHALL be disabled until both a resume — uploaded or
selected — and a job description are provided. The intake SHALL render inside the app shell as the
first step of the staged workspace, not as a standalone screen.

The list of previously tailored resumes SHALL offer at most the **three most recent finished**
ones, identified by their target role, SHALL allow **exactly one** to be selected, and SHALL be
omitted entirely when the candidate has none or when it cannot be loaded — uploading remains
available either way. Selecting a resume and providing a file SHALL be mutually exclusive, so the
submitted resume is never ambiguous. Starting from a selected resume SHALL use that run's own
tailored result as the new source text and SHALL NOT require the candidate to supply the document
again.

#### Scenario: Continue is gated on both inputs

- **WHEN** either the resume or the job description is missing
- **THEN** the Continue action is disabled

#### Scenario: Resume can be provided by drop or browse

- **WHEN** the candidate drops a file or browses to a file
- **THEN** the resume input is accepted and shown as provided

#### Scenario: At most three previous resumes are offered

- **WHEN** the candidate has more than three finished tailored resumes
- **THEN** only the three most recent are offered for selection, newest first

#### Scenario: Unfinished resumes are not offered

- **WHEN** a run is still awaiting answers or has failed
- **THEN** it does not appear among the selectable resumes

#### Scenario: Selecting a previous resume starts a run from it

- **WHEN** the candidate selects one of their tailored resumes, provides a job description, and
  activates Continue
- **THEN** a run starts from that resume's tailored text, with no re-upload

#### Scenario: A file and a selection are mutually exclusive

- **WHEN** the candidate selects a previous resume after choosing a file, or chooses a file after
  selecting a previous resume
- **THEN** the earlier input is cleared, leaving exactly one resume provided

#### Scenario: The list is absent when there is nothing to offer

- **WHEN** the candidate has no finished tailored resumes, or the list fails to load
- **THEN** no selection list is shown and the resume can still be uploaded

#### Scenario: A selected resume that cannot be opened is reported

- **WHEN** the selected run cannot be fetched or carries no result
- **THEN** the panel reports it and does not start a run

#### Scenario: Continue starts a run

- **WHEN** both inputs are provided and Continue is activated
- **THEN** the app submits intake and creates a run, advancing to the interview step

### Requirement: Interview is presented one question at a time

The SPA SHALL present the run's questions **one at a time as a chat transcript**: the live
question SHALL be shown as a coach message with a free-text composer for the reply, and every
question already answered SHALL remain visible above it as a coach-message / candidate-reply pair.
Each coach message SHALL display its **position in the set as "Question N of M"**, where N is the
question's 1-based index and M is the total number of questions returned by the run. The app SHALL
advance to the next question only after the current one is answered, and SHALL submit all
collected answers together in **one** request when the last question is answered.

The questions presented SHALL be exactly the static array returned by the create-run endpoint, in
order. The interview SHALL NOT call a model to produce, rephrase, score, or follow up on a
question or an answer.

#### Scenario: Questions advance sequentially

- **WHEN** the candidate answers the current question and advances
- **THEN** the next unanswered question is shown until none remain

#### Scenario: Answered questions remain visible as a transcript

- **WHEN** the candidate has answered one or more questions and a later question is live
- **THEN** each earlier question and the candidate's own answer to it are still displayed, in order,
  above the live question

#### Scenario: Every question shows its number and the total

- **WHEN** a question is displayed
- **THEN** it is labelled with its 1-based position and the total question count

#### Scenario: All answers are submitted as one batch

- **WHEN** the last question is answered
- **THEN** the app submits the full set of answers to the answers endpoint in a single request

#### Scenario: The interview makes no model calls

- **WHEN** the candidate moves through the whole interview
- **THEN** no request other than the single batched answers submission is made, and the displayed
  questions are unchanged from those the create-run response supplied

### Requirement: Writer output is streamed to the review step

The SPA SHALL consume the streamed writer output, showing each part of the resume as it is completed,
and SHALL render the final structured resume when the terminal result arrives. When the stream
restarts, the SPA SHALL clear the draft and show the new one. A draft SHALL NOT be editable,
downloadable or stored.

#### Scenario: Progress then final resume

- **WHEN** the answers are submitted and the stream runs
- **THEN** the UI shows generating progress and then renders the returned `TailoredResume`

#### Scenario: The resume appears while it is written

- **WHEN** the writer has finished the summary and the first role but not the rest
- **THEN** the candidate already sees the summary and that role

#### Scenario: A restarted draft

- **WHEN** the stream restarts
- **THEN** the first draft is cleared, and no text of it is mixed into the second

### Requirement: Structured resume is rendered with the audit

The review step SHALL render the `ResumeObject` (summary, skills, experience, education) as a
document preview alongside an insights panel, and the panel SHALL surface the run's match score,
the `changes` made, and any `still_missing` items, so the candidate sees what was tailored and
what remains ungrounded. The insights SHALL be derived from the run data already returned; the
review SHALL NOT make a model call to produce them.

#### Scenario: Review shows resume and still_missing

- **WHEN** a `TailoredResume` with `still_missing` is rendered
- **THEN** the resume content and the `still_missing` items are both shown

#### Scenario: Review surfaces the score and the changes

- **WHEN** the review step renders a completed run
- **THEN** the match score and each entry of `changes` are shown in the insights panel

### Requirement: API calls carry the auth token and reuse core types

The SPA's API client SHALL attach the caller's identity (`Authorization: Bearer <idToken>` in
production, the dev owner in dev-auth) to every request, and SHALL type requests/responses with
the shared `@resumegraph/core` schemas.

When a request is rejected for missing or invalid credentials, the app SHALL present a
signed-out state that **offers a working sign-in action** — the signed-out state MUST NOT be a
dead end from which the user cannot authenticate.

#### Scenario: Requests are authenticated

- **WHEN** the client issues any owner-scoped request
- **THEN** it includes the caller's identity header

#### Scenario: A 401 surfaces as signed-out

- **WHEN** an owner-scoped request returns 401
- **THEN** the app presents a signed-out state rather than proceeding

#### Scenario: The signed-out state can be exited

- **WHEN** the app is in a signed-out state
- **THEN** a sign-in control is present that initiates authentication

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

### Requirement: Tailoring is a staged, guided workspace

The tailoring workspace SHALL present the run as an explicit sequence of stages — Upload, then
Interview, then Review — with a visible progress indicator that marks completed, current, and
pending stages distinctly and follows the run's progress, and SHALL show branded progress while
the posting/resume is analyzed and while the writer streams.

#### Scenario: Stage indicator follows the run

- **WHEN** the run advances from intake to interview to review
- **THEN** the stage indicator reflects the current stage at each transition

#### Scenario: Completed and pending stages are distinguishable

- **WHEN** the run is at the interview stage
- **THEN** Upload is marked complete, Interview is marked current, and Review is marked pending

#### Scenario: Progress is shown during analysis and writing

- **WHEN** the run is analyzing or the writer is streaming
- **THEN** the workspace shows a branded progress state rather than a raw stream dump

### Requirement: The interview shows the target job it is interviewing for

When the create-run response carries a job summary, the interview SHALL display the target role —
its title, the hiring company when the posting named one, and the required keywords — so the
candidate knows what they are answering against. When no job summary is present, the workspace
SHALL omit that panel rather than render placeholder content.

#### Scenario: Target job is shown from the run's own analysis

- **WHEN** a run whose response includes a job summary reaches the interview
- **THEN** the target title, company, and keywords from that summary are displayed

#### Scenario: Absent job summary omits the panel

- **WHEN** a run's response carries no job summary
- **THEN** no target-job panel is rendered and no placeholder values are shown

### Requirement: The review step leads to the document, not only to the clipboard

When tailoring finishes, the review step SHALL offer the candidate a way into the **designer** for
that run, alongside the existing copy-out affordance — so the flow ends at a document the
candidate can use rather than at a block of text.

The copy-out SHALL serialize the **presented** resume: the writer's output with any stored edits
applied. A candidate who has corrected a bullet SHALL NOT get the uncorrected wording when they
copy the resume out.

The review step's own presentation of the resume, its audit panel, and its match scores SHALL be
otherwise unchanged. Nothing about the interview, the streaming write, or the scoring moves.

#### Scenario: A finished run offers the designer

- **WHEN** the writer finishes and the review step renders
- **THEN** a control leads to that run's designer

#### Scenario: Copy-out reflects the candidate's edits

- **WHEN** a candidate has edited a resume and then copies it out
- **THEN** the copied text contains the edited wording

#### Scenario: An unfinished run offers no designer

- **WHEN** a run has not produced a tailored resume
- **THEN** the designer is not offered

### Requirement: The intake can start from an application

When the Tailor flow is opened for an application, the intake SHALL show the application's posting
in the job field, captioned with the application's company, and SHALL let the candidate edit it. It
SHALL send the application's id and SHALL send the job text only when the candidate edited it.

#### Scenario: Unedited posting is not sent back

- **WHEN** the candidate starts tailoring for an application without editing the job field
- **THEN** the request names the application and carries no job text

### Requirement: The Review step offers to track the application

The Review step of a tailored run with a posting SHALL offer **Track this application**, or **Open
application** when the run is already linked to one.

#### Scenario: Tracking after tailoring

- **WHEN** the candidate finishes a tailored run that no application links and chooses Track this
  application
- **THEN** an application is created from the run and opened
