## MODIFIED Requirements

### Requirement: Tailoring is a staged, guided workspace

Tailoring SHALL be presented as a **full-screen wizard** that covers the whole screen, outside the
app's shell, for a guest and for a signed-in candidate alike. Opening it SHALL slide it in over the
current screen; leaving it SHALL return to the screen it was opened from. The wizard SHALL move
through its steps in order — **Resume, Job, Analysis, Coaching, Building, Template** — showing one
step at a time with a progress indicator that marks completed, current and pending steps
distinctly and follows the run's progress. Steps whose input the candidate gave SHALL be reachable
again with **Back** until the run is created; once the run is created, Back SHALL NOT discard it.
The wizard SHALL offer a way to leave at every step, and leaving SHALL ask for confirmation once a
run has been created.

#### Scenario: Steps follow the run

- **WHEN** the run advances from intake to analysis, interview, writing and review
- **THEN** the wizard shows the Analysis, Coaching, Building and Template steps in turn and the
  progress indicator follows

#### Scenario: Completed and pending steps are distinguishable

- **WHEN** the wizard is at the Coaching step
- **THEN** Resume, Job and Analysis are marked complete, Coaching current, and Building and
  Template pending

#### Scenario: The wizard is full screen for guests and accounts

- **WHEN** a guest opens `/try/tailor` or a signed-in candidate opens `/resumes/new`
- **THEN** the wizard covers the whole screen and no app shell is shown

#### Scenario: Back returns to an earlier input before the run starts

- **WHEN** the candidate is at the Job step and presses Back
- **THEN** the Resume step is shown with their choice kept

#### Scenario: Leaving after the run started asks first

- **WHEN** a run has been created and the candidate chooses to leave
- **THEN** the wizard asks for confirmation before closing

### Requirement: Intake panel captures resume and job

The wizard's **Resume** step SHALL offer the sources the candidate has: **their career record**,
which SHALL be the default when they have one; **a document** by drag-and-drop or file browse;
and, where offered, **typing a resume in**. Exactly one source SHALL be selected at a time, so the
submitted resume is never ambiguous; choosing a document SHALL replace the career record as the
source for this run only. The **Job** step SHALL take the posting in a text field. _Next_ on the
Resume step SHALL be disabled until a source is ready, and starting the run from the Job step
SHALL be disabled until a posting is given. When the wizard is opened for a tracked application,
the Job step SHALL show that application's posting, captioned with its company and editable, and
the run SHALL name the application and carry the job text only when the candidate edited it.

#### Scenario: The career record is the default source

- **WHEN** a candidate with a career record opens the wizard
- **THEN** the Resume step has the career record selected and Next is enabled

#### Scenario: A document can be provided by drop or browse

- **WHEN** the candidate drops a file or browses to one
- **THEN** the document is accepted, shown as provided, and becomes the run's source

#### Scenario: Next is gated on a source

- **WHEN** no source is selected or ready
- **THEN** Next on the Resume step is disabled

#### Scenario: The run is gated on a posting

- **WHEN** the Job step has no posting
- **THEN** the action that starts the run is disabled

#### Scenario: Starting the run

- **WHEN** a source and a posting are given and the candidate starts the run
- **THEN** the app submits the intake and creates a run, advancing to the Analysis step

#### Scenario: An application's posting is not sent back unedited

- **WHEN** the wizard was opened for an application and the candidate starts without editing the
  posting
- **THEN** the request names the application and carries no job text

### Requirement: Writer output is streamed to the review step

The SPA SHALL consume the streamed writer output during the **Building** step and SHALL show the
tailored resume **assembling in view**, part by part in reading order — the summary, each role and
then its bullets, the skills, the education. Where the stream carries the structured resume, each
part SHALL appear as soon as the stream holds it complete; where it does not, each part SHALL appear
from the terminal result once it arrives. Only the writer's real output SHALL be shown: a part SHALL
be shown only once it is complete, a stream that cannot be read yet SHALL leave the last readable
state in place, and raw stream text SHALL never appear. Once every part is shown the wizard SHALL
move to the Template step, showing exactly the returned `TailoredResume`. A failed stream SHALL
leave the wizard at the Building step with the error and the retry the workspace already offered.

#### Scenario: The resume fills in as it streams

- **WHEN** the stream holds the summary and the first role but not yet the skills
- **THEN** the summary and the first role are shown and the skills are not

#### Scenario: A result that arrives whole is assembled in view

- **WHEN** the writer's result arrives without the stream having carried any part of it
- **THEN** its parts appear one after another in reading order, and then the Template step shows
  exactly the returned `TailoredResume`

#### Scenario: Raw output is never shown

- **WHEN** a streamed chunk ends mid-token, or carries progress text rather than the resume
- **THEN** the previous readable resume stays on screen and no raw stream text appears

## ADDED Requirements

### Requirement: The analysis is shown from the run's own data

While the run is analyzed, the **Analysis** step SHALL lay out the candidate's resume from the
source text the run was given — its sections and lines — so the candidate sees their own material
being read. When the create-run response arrives, the step SHALL show the posting's target role and
its requirements, each settling against the candidate's experience as **met**, **partial** or
**missing** according to the run's gap report, and the match score from that report. The step
SHALL show no figure, percentage or count that does not come from the run: progress before the
analysis returns SHALL be indeterminate. When the analysis returns, the step SHALL hold long enough
for the matches to be read, and SHALL offer _Continue_ to the Coaching step rather than advancing on
a timer.

#### Scenario: The candidate's own resume is laid out while waiting

- **WHEN** the run has been created and the analysis has not returned
- **THEN** lines from the candidate's own resume text are shown and no numeric progress is shown

#### Scenario: Requirements are matched from the gap report

- **WHEN** the analysis returns a gap report with a met, a partial and a missing requirement
- **THEN** each requirement is shown with its own state and the report's match score is shown

#### Scenario: The candidate moves on when ready

- **WHEN** the matches are shown
- **THEN** the wizard stays on the Analysis step until the candidate chooses Continue

### Requirement: A template is chosen before the wizard finishes

The **Template** step SHALL show the finished resume rendered in a selected template beside its
audit — the match score before and after tailoring, the changes made, and what is still missing —
and SHALL let the candidate switch among the catalog's templates, re-rendering the resume in each.
Choosing a template SHALL save it as the resume's presentation through the existing presentation
request. The step SHALL offer **Open my resume**, which finishes the wizard into that resume's
preview page; where the run has a posting and no linked application, it SHALL also offer **Track
this application**, or **Open application** when one is linked. A guest finishing the wizard SHALL
reach the preview page with download unavailable and the offer to create an account, as the guest
rules already provide.

#### Scenario: The resume is shown in the chosen template

- **WHEN** the candidate picks a different template
- **THEN** the resume is re-rendered in it and the choice is saved as the resume's presentation

#### Scenario: Finishing opens the preview

- **WHEN** the candidate chooses Open my resume
- **THEN** the wizard closes into that resume's preview page

#### Scenario: A guest finishes without download

- **WHEN** a guest finishes the wizard
- **THEN** the preview is shown, download is unavailable, and creating an account is offered

### Requirement: The wizard's motion respects the reader and never blocks input

Every animation in the wizard SHALL animate only transform and opacity, SHALL NOT delay focus,
typing or activation of a control, and SHALL collapse to an immediate change when the reader
prefers reduced motion. Moving between steps SHALL move keyboard focus to the new step's heading,
and the current step's name SHALL be announced to assistive technology.

#### Scenario: Reduced motion makes changes immediate

- **WHEN** the reader prefers reduced motion and the wizard changes step
- **THEN** the new step appears without a sliding or fading transition

#### Scenario: Focus follows the step

- **WHEN** the wizard moves to a new step
- **THEN** keyboard focus is on that step's heading

#### Scenario: Input is never held by an animation

- **WHEN** a step's entrance animation is running
- **THEN** its controls already accept input
