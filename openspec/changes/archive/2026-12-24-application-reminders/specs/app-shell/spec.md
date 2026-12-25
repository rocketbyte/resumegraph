# app-shell — Delta

## MODIFIED Requirements

### Requirement: Documents is the landing section

The landing section for a signed-in user SHALL be **Applications** when the account has at least one
non-archived application that is not closed, and the document library otherwise; while that is
being determined, the shell SHALL show its loading state rather than either section. An address
naming a section SHALL always open that section. The shell SHALL NOT present a separate dashboard.
Unknown paths SHALL redirect to the document library. Nothing the removed dashboard carried may be
lost: the primary create action SHALL remain reachable from the shell chrome, and the plan and
remaining quota SHALL remain visible in the sidebar and on the plan screen.

Documents SHALL list the user's saved work as cards showing role, recency, status, and match score
where known, and SHALL show a guiding empty state with a start action when there is none. No card
SHALL expose resume text or interview answers.

#### Scenario: Signing in lands on the documents library

- **WHEN** an authenticated user with no active application opens the app root
- **THEN** the document library is shown, and no dashboard section exists in the navigation

#### Scenario: Signing in during a job search lands on Applications

- **WHEN** an authenticated user with an active application opens the app root
- **THEN** the Applications section is shown

#### Scenario: An explicit address wins

- **WHEN** a user with an active application opens the document library's address
- **THEN** the document library is shown

#### Scenario: Unknown path redirects to Documents

- **WHEN** the user navigates to an unrecognized path
- **THEN** the app redirects to the document library

#### Scenario: The create action survives the removal

- **WHEN** the user is on any listing screen
- **THEN** an action to start a new tailored resume is present in the shell chrome

#### Scenario: Quota stays visible and recoverable

- **WHEN** the usage lookup fails
- **THEN** the plan screen renders a retry rather than a blank panel, and no screen is left
  showing a stale or invented quota

#### Scenario: Documents lists real work without widening exposure

- **WHEN** the user has previous runs
- **THEN** each is a card with its role, recency, status, and score where known, and none exposes
  resume text or interview answers
