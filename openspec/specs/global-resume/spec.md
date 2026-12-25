# global-resume Specification

## Purpose

TBD - created by archiving change career-profile-plain-editor. Update Purpose after archive.

## Requirements

### Requirement: The career record is edited without template or style controls

The career profile screen SHALL show the record without the template and style panel that tailored
resumes have, because the record is never sent to anyone and its look is not the candidate's to
choose. The screen's actions (adding a resume, saving, deleting the record) SHALL remain available
without that panel. Adding a resume SHALL open in a dialog the candidate can always close (its close
button, Escape, outside it, or Cancel) however many resumes it lists, with the list scrolling inside
it and the upload choice still in view.

#### Scenario: No template choice on the record

- **WHEN** the candidate opens their career profile
- **THEN** the record fills the width and no template or style controls are shown

#### Scenario: Adding a resume can always be closed

- **WHEN** the candidate presses "Add a resume" and has more resumes than fit on screen
- **THEN** a dialog opens whose list scrolls inside it, and its close button and Cancel stay
  visible
