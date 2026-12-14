## ADDED Requirements

### Requirement: The career record is edited without template or style controls

The career profile screen SHALL show the record without the template and style panel that tailored
resumes have, because the record is never sent to anyone and its look is not the candidate's to
choose. The screen's actions (adding a resume, saving, deleting the record) SHALL remain available
without that panel, and the panel for adding a resume SHALL open where the candidate asked for it.

#### Scenario: No template choice on the record

- **WHEN** the candidate opens their career profile
- **THEN** the record fills the width and no template or style controls are shown

#### Scenario: Adding a resume opens at the top

- **WHEN** the candidate presses "Add a resume" in the screen's header
- **THEN** the panel for adding a resume opens under the header, above the record
