## MODIFIED Requirements

### Requirement: Writer output is streamed to the review step

The SPA SHALL consume the streamed writer output, showing progress while it generates, and when
the terminal result arrives SHALL open that run's saved-resume page as its review.

#### Scenario: Progress then the saved resume

- **WHEN** the answers are submitted and the stream runs
- **THEN** the UI shows generating progress and then opens the run's saved-resume page

### Requirement: Structured resume is rendered with the audit

The review SHALL be the run's saved-resume page: the resume rendered in its template alongside an
insights panel that surfaces the match before and after tailoring, the requirements evidenced,
the `changes` made, and any `still_missing` items. The insights SHALL be derived from the stored
run; the review SHALL NOT make a model call to produce them, and the tailoring flow SHALL NOT
render a second review of its own.

#### Scenario: Review shows resume and still_missing

- **WHEN** a finished run with `still_missing` items is opened
- **THEN** the resume and the `still_missing` items are both shown

#### Scenario: Review surfaces the score and the changes

- **WHEN** a finished tailored run is opened
- **THEN** the match score and each entry of `changes` are shown in the insights panel

### Requirement: The review step leads to the document, not only to the clipboard

When tailoring finishes, the review SHALL offer the candidate a way into the **designer** for that
run, alongside an export of the resume as text — so the flow ends at a document the candidate can
use rather than at a block of text.

The text export SHALL serialize the **presented** resume: the writer's output with any stored
edits applied. A candidate who has corrected a bullet SHALL NOT get the uncorrected wording.

#### Scenario: A finished run offers the designer

- **WHEN** the writer finishes and the review opens
- **THEN** a control leads to that run's designer

#### Scenario: Export reflects the candidate's edits

- **WHEN** a candidate has edited a resume and then exports it as text
- **THEN** the exported text contains the edited wording

#### Scenario: An unfinished run offers no designer

- **WHEN** a run has not produced a tailored resume
- **THEN** the designer is not offered
