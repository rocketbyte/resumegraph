## MODIFIED Requirements

### Requirement: Writer output is streamed to the review step

The SPA SHALL consume the streamed writer output during the **Building** step and SHALL show the
tailored resume **assembling in view** on a whole page sized to the screen, part by part in reading
order — the summary, each role and then its bullets, the skills, the education. Where the stream
carries the structured resume, each part SHALL appear as soon as the stream holds it complete; where
it does not, each part SHALL appear from the terminal result once it arrives. Only the writer's real
output SHALL be shown as the resume: a part SHALL be shown only once it is complete, a stream that
cannot be read yet SHALL leave the last readable state in place, and raw stream text SHALL never
appear. Until the first part is readable, the page SHALL show a drafting animation in a resume's
shape that contains no text, beside the posting's own keywords and the writer's phases. The phases
SHALL be paced in time and SHALL NOT present a percentage. Once every part is shown the wizard SHALL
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

#### Scenario: The wait shows the page being drafted

- **WHEN** no part of the resume is readable yet
- **THEN** a whole page is shown drafting itself without text, with the posting's keywords and the
  writer's phases, and no percentage

### Requirement: The analysis is shown from the run's own data

While the run is analyzed, the **Analysis** step SHALL lay out the candidate's resume from the
source text the run was given — its name, sections, lines and bullets — on a page sized to the
screen, and SHALL show it being read by a scanner whose light falls on exactly the lines it passes.
When the create-run response arrives, the step SHALL show the posting's target role and its
requirements, each settling against the candidate's experience as **met**, **partial** or
**missing** according to the run's gap report, and the match score from that report. The step
SHALL show no figure, percentage or count that does not come from the run: progress before the
analysis returns SHALL be indeterminate, and any line describing the work SHALL name what is done,
not how much. When the analysis returns, the step SHALL hold long enough for the matches to be read,
and SHALL offer _Continue_ to the Coaching step rather than advancing on a timer.

#### Scenario: The candidate's own resume is laid out while waiting

- **WHEN** the run has been created and the analysis has not returned
- **THEN** lines from the candidate's own resume text are shown on a page and no numeric progress
  is shown

#### Scenario: Requirements are matched from the gap report

- **WHEN** the analysis returns a gap report with a met, a partial and a missing requirement
- **THEN** each requirement is shown with its own state and the report's match score is shown

#### Scenario: The candidate moves on when ready

- **WHEN** the matches are shown
- **THEN** the wizard stays on the Analysis step until the candidate chooses Continue

### Requirement: A template is chosen before the wizard finishes

The **Template** step SHALL lead with the result: the tailored match score, shown rising from the
original score when it rose, and **Open my resume**. Below them it SHALL show the catalog's
templates in one row and the finished resume rendered in the selected one, re-rendering it as the
candidate switches. The changes the writer made, and what is still missing, SHALL be available from
a control on the step rather than shown as a list beside the resume. Choosing a template SHALL save
it as the resume's presentation through the existing presentation request. **Open my resume**
finishes the wizard into that resume's preview page; where the run has a posting and no linked
application, the step SHALL also offer **Track this application**, or **Open application** when one
is linked. A guest finishing the wizard SHALL reach the preview page with download unavailable and
the offer to create an account, as the guest rules already provide.

#### Scenario: The resume is shown in the chosen template

- **WHEN** the candidate picks a different template
- **THEN** the resume is re-rendered in it and the choice is saved as the resume's presentation

#### Scenario: The improvement leads

- **WHEN** the tailored score is higher than the original
- **THEN** the step opens with the tailored score, its rise from the original, and Open my resume

#### Scenario: What changed is one step away

- **WHEN** the candidate asks to see what changed
- **THEN** the writer's changes and what is still missing are shown

#### Scenario: Finishing opens the preview

- **WHEN** the candidate chooses Open my resume
- **THEN** the wizard closes into that resume's preview page

#### Scenario: A guest finishes without download

- **WHEN** a guest finishes the wizard
- **THEN** the preview is shown, download is unavailable, and creating an account is offered

### Requirement: The wizard's motion respects the reader and never blocks input

Every animation in the wizard SHALL animate only transform, opacity, and — for a step changing
hands — a short blur, SHALL NOT delay focus, typing or activation of a control, and SHALL collapse to
an immediate change when the reader prefers reduced motion. Decorative colour drawn behind the steps
SHALL be hidden from assistive technology, SHALL hold still when the reader prefers reduced motion,
and SHALL fall back to a static gradient where it cannot be drawn. A celebration SHALL play at most
once, only when the score rose, and never for a reader who prefers reduced motion. Moving between
steps SHALL move keyboard focus to the new step's heading, and the current step's name SHALL be
announced to assistive technology. Input fields SHALL keep their size as their content grows, so
that what follows them does not move.

#### Scenario: Reduced motion makes changes immediate

- **WHEN** the reader prefers reduced motion and the wizard changes step
- **THEN** the new step appears without a sliding or fading transition, and the colour behind it is
  still

#### Scenario: Focus follows the step

- **WHEN** the wizard moves to a new step
- **THEN** keyboard focus is on that step's heading

#### Scenario: Input is never held by an animation

- **WHEN** a step's entrance animation is running
- **THEN** its controls already accept input

#### Scenario: Answering does not move the answer box

- **WHEN** the candidate answers a question and moves to the next
- **THEN** the next question's answer box is where the previous one was
