## MODIFIED Requirements

### Requirement: Structured resume is rendered with the audit

The review step SHALL render the `ResumeObject` (summary, skills, experience, education) as a
document preview alongside an insights panel, and the panel SHALL surface the run's match score,
the `changes` made, and any `still_missing` items, so the candidate sees what was tailored and
what remains ungrounded. The insights SHALL be derived from the run data already returned; the
review SHALL NOT make a model call to produce them.

The score the review presents SHALL be the **post-tailoring** score — the tailored resume's match,
not the uploaded resume's. The panel SHALL show the pre-tailoring score beside it and the movement
between the two, so the candidate can see what the interview earned rather than a bare number.

Each score SHALL be labelled for what it measures, and the post-tailoring score SHALL NOT be
described as an independent re-audit of the written resume.

Where the post-tailoring score is unavailable, the review SHALL fall back to the pre-tailoring score
labelled as such, rather than showing nothing or an unlabelled number.

#### Scenario: Review shows resume and still_missing

- **WHEN** a `TailoredResume` with `still_missing` is rendered
- **THEN** the resume content and the `still_missing` items are both shown

#### Scenario: Review surfaces the score and the changes

- **WHEN** the review step renders a completed run
- **THEN** the match score and each entry of `changes` are shown in the insights panel

#### Scenario: The review shows the tailored resume's score

- **WHEN** the review step renders a completed run whose post-tailoring score differs from its
  pre-tailoring score
- **THEN** the score presented as the run's match is the post-tailoring one

#### Scenario: The movement is visible

- **WHEN** both scores are known
- **THEN** the panel shows the pre-tailoring score, the post-tailoring score, and the change
  between them

#### Scenario: Each number says what it measures

- **WHEN** the two scores are shown together
- **THEN** the pre-tailoring one is identified as measuring the original resume and the
  post-tailoring one as measuring the tailored resume

#### Scenario: A missing post-tailoring score degrades honestly

- **WHEN** the review renders and no post-tailoring score is available
- **THEN** the pre-tailoring score is shown, labelled as the original resume's match

#### Scenario: The interview still shows the original score

- **WHEN** the interview step renders, before any tailored resume exists
- **THEN** it shows the pre-tailoring score, which is the only one that exists at that point
