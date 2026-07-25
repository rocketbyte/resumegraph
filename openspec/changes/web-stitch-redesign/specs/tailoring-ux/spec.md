## MODIFIED Requirements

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

## ADDED Requirements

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
