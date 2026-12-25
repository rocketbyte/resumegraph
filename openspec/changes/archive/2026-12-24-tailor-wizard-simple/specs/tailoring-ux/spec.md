## MODIFIED Requirements

### Requirement: Tailoring is a staged, guided workspace

Tailoring SHALL be presented as a **full-screen wizard** that covers the whole screen, outside the
app's shell, for a guest and for a signed-in candidate alike. Opening it SHALL slide it in over the
current screen; leaving it SHALL return to the screen it was opened from. The wizard SHALL show
**four steps** — **Your resume, The job, A few questions, Ready** — one screen at a time, with the
current step's name, its number out of four and a four-part progress bar that follows the run. The
analysis SHALL open the questions step and the writing SHALL be a wait within the last step. Each
screen SHALL show one heading, at most one line under it, and one main action. Steps whose input
the candidate gave SHALL be reachable again with **Back** until the run is created; once the run is
created, Back SHALL NOT discard it. The wizard SHALL offer a way to leave at every step, and leaving
SHALL ask for confirmation once a run has been created.

#### Scenario: Steps follow the run

- **WHEN** the run advances from intake to analysis, interview, writing and review
- **THEN** the header shows A few questions as step 3 of 4 during the analysis and the interview,
  and step 4 of 4 while writing and when ready

#### Scenario: Stage indicator follows the run

- **WHEN** the run advances from intake to interview to review
- **THEN** the step name, its number out of four and the bar reflect the current step at each
  transition

#### Scenario: Completed and pending stages are distinguishable

- **WHEN** the run is at the interview
- **THEN** the first two parts of the bar are filled, the third is filled as current, and the fourth
  is empty

#### Scenario: Progress is shown during analysis and writing

- **WHEN** the run is analyzing or the writer is streaming
- **THEN** the wizard shows a calm progress state rather than a raw stream dump

#### Scenario: The wizard is full screen for guests and accounts

- **WHEN** a guest opens `/try/tailor` or a signed-in candidate opens `/resumes/new`
- **THEN** the wizard covers the whole screen and no app shell is shown

#### Scenario: Back returns to an earlier input before the run starts

- **WHEN** the candidate is at The job and presses Back
- **THEN** Your resume is shown with their choice kept

#### Scenario: Leaving after the run started asks first

- **WHEN** a run has been created and the candidate chooses to leave
- **THEN** the wizard asks for confirmation before closing

### Requirement: The analysis is shown from the run's own data

While the run is analyzed, the wizard SHALL show an indeterminate wait and lines naming what is
being done, never a figure that does not come from the run. When the create-run response arrives,
it SHALL show the match score from the gap report, the number of requirements the resume clearly
shows out of all of them, and, when there are questions, how many there are and roughly how long
they take. It SHALL offer **Start the questions** as the main action, **See the details** to show
each requirement as met, partly met or missing, and **Skip and write it now** to write without
answering. It SHALL NOT advance on a timer.

#### Scenario: The wait shows no invented progress

- **WHEN** the run has been created and the analysis has not returned
- **THEN** no numeric progress is shown

#### Scenario: The match is summarized from the gap report

- **WHEN** the analysis returns two met, one partial and one missing requirement with two questions
- **THEN** the score is shown with "2 of 4" requirements clearly shown and 2 short questions

#### Scenario: The details are one click away

- **WHEN** the candidate chooses See the details
- **THEN** each requirement is listed under met, partly met or missing

#### Scenario: Writing without answers

- **WHEN** the candidate chooses Skip and write it now
- **THEN** the answers are submitted empty and the resume is written

### Requirement: A template is chosen before the wizard finishes

The final step SHALL show the finished resume rendered in the selected template beside a short
panel: that it is ready, the match score before and after when both exist, at most three of the
writer's changes, **Open my resume** as the main action, and **Download PDF** and **Change
template** as secondary links. Changing the template SHALL re-render the resume and save the choice
as the resume's presentation through the existing presentation request. All of the writer's changes
and what is still missing SHALL be reachable from the panel when there are more than three. **Open
my resume** finishes the wizard into that resume's preview page; where the run has a posting, the
panel SHALL also offer **Track this application**, or **Open application** when one is linked. A
guest SHALL see no download and the offer to create an account.

#### Scenario: The resume is shown in the chosen template

- **WHEN** the candidate changes the template
- **THEN** the resume is re-rendered in it and the choice is saved as the resume's presentation

#### Scenario: The improvement is shown plainly

- **WHEN** the tailored score is higher than the original
- **THEN** both scores are shown, the original first

#### Scenario: Finishing opens the preview

- **WHEN** the candidate chooses Open my resume
- **THEN** the wizard closes into that resume's preview page

#### Scenario: A guest finishes without download

- **WHEN** a guest reaches the final step
- **THEN** Download PDF is not offered and creating an account is

## ADDED Requirements

### Requirement: A question can be skipped

Each question SHALL offer **I don't have this experience** beside the main action. Choosing it SHALL
leave that question out of the answers and move on, submitting at the last question as an answer
would. A question the candidate skipped and later returns to SHALL show no answer.

#### Scenario: A skipped question is not sent

- **WHEN** the candidate skips the first of two questions and answers the second
- **THEN** the submitted answers hold only the second question's answer

### Requirement: An answer says where it happened

When the run offers the resume's roles, each question SHALL ask **Where did you do this?** with the
roles shown by company, title and years, and a **Somewhere else** choice for work outside them. No
role SHALL be preselected, and the question SHALL NOT be answered until a place is chosen. The
answer box's label and placeholder SHALL suit any field of work.

#### Scenario: The place is required

- **WHEN** the candidate has typed an answer but chosen no place
- **THEN** the main action is unavailable until a role or Somewhere else is chosen
