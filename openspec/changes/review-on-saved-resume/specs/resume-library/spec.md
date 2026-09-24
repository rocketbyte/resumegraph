## ADDED Requirements

### Requirement: A finished tailored resume offers adding its experience to the career profile

The saved-resume page of a finished tailored resume SHALL offer adding the run's experience to the
candidate's career profile, as one of the page's actions. When the page is opened directly on
completing an interview, the offer SHALL be announced beside that action and SHALL be dismissible
without adding.

Adding SHALL start the existing profile ingestion for that run and SHALL NOT write the career
profile itself: the candidate reviews the proposed merge on the career profile. The page SHALL say
when the ingestion allowance is spent or the addition failed, and that nothing on the profile
changed. The offer SHALL NOT be shown for a document started from a blank page.

#### Scenario: Offered on arrival from an interview

- **WHEN** the candidate finishes an interview and the saved resume opens
- **THEN** the add-to-profile action is announced, and "Not now" dismisses it without adding

#### Scenario: Adding hands off to the merge review

- **WHEN** the candidate adds the experience
- **THEN** the run is sent for ingestion and the page links to the career profile to review the
  changes, stating that nothing has changed yet

#### Scenario: A blank-page document is not offered

- **WHEN** a resume started from a blank page is opened
- **THEN** no add-to-profile action is shown
