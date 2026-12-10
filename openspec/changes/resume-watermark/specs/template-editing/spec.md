## ADDED Requirements

### Requirement: The candidate can watermark the resume

The candidate SHALL be able to give a resume one watermark of their own from the editor: its text
(one line of at most 60 characters), its position (diagonal, centre, tiled, or a line in the top
or bottom margin), its colour and its opacity, within bounds that keep the resume readable. It
SHALL be saved with the resume's presentation, drawn in the editor and every read-only view, and
printed on every page of the PDF. It SHALL be available on every plan.

#### Scenario: Marking a copy as a draft

- **WHEN** the candidate turns the watermark on and types "Draft"
- **THEN** "Draft" shows across every page in the editor, the resume saves, and the PDF prints it
  on every page

#### Scenario: Turning it off

- **WHEN** the candidate turns the watermark off
- **THEN** the pages show no watermark of theirs and the resume saves without one

### Requirement: The editor shows the brand watermark the file will carry

For an account without `template_export`, the editor and the read-only views SHALL draw the brand
watermark over every page, as the PDF will, and the export control SHALL offer the PDF as
watermarked and name the plan that removes the mark. The plain-text export SHALL stay behind that
plan.

#### Scenario: A free account sees the mark before downloading

- **WHEN** an account without the export entitlement opens a resume in the editor
- **THEN** the brand watermark shows over every page, and the export control offers the
  watermarked PDF and the plan that removes it

#### Scenario: A paid account sees no brand mark

- **WHEN** an account with the export entitlement opens a resume
- **THEN** no brand watermark is drawn and the export control offers the clean PDF and plain text
