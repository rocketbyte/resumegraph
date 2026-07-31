## MODIFIED Requirements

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
