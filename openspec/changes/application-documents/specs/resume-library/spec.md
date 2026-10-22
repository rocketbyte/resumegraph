# resume-library — Delta

## ADDED Requirements

### Requirement: A document shows the applications it belongs to

A library card and list row whose document is linked to an application SHALL show a chip naming the
company and the application's stage, as text, that opens the application, and SHALL indicate when
there is more than one. The chip SHALL be built from the document-link index and SHALL NOT widen
what the listing exposes.

#### Scenario: A tracked resume

- **WHEN** the library shows a resume linked to the Acme application in Interviewing
- **THEN** its card shows a chip reading Acme and Interviewing that opens that application

### Requirement: A tailored resume can be tracked from the library

The menu of a library card for a tailored document with a posting SHALL offer **Track this
application**, which creates the application from the run and opens it, or **Open application**
when one already links the document. The saved-resume page SHALL offer the same. A document started
from scratch SHALL NOT offer tracking.

#### Scenario: Tracking from the card menu

- **WHEN** the owner chooses Track this application on an untracked tailored resume
- **THEN** an application is created from it and opened

#### Scenario: Already tracked

- **WHEN** the card menu of a tracked resume is opened
- **THEN** it offers Open application instead of Track this application
