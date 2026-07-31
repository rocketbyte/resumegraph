## MODIFIED Requirements

### Requirement: A saved resume opens in its template and can be designed

A saved resume SHALL be shown in the template stored for it, or in the catalog's default template
when none has been stored — not in an unnamed generic layout.

The saved-resume page SHALL offer a way into the **designer** for that resume, at an address of
its own, so a candidate can return to a resume and correct it without re-running the tailoring.

The designer's address SHALL identify the run it edits, and MAY carry the template being
previewed, so that a chosen template survives a reload.

A run that has not produced a tailored resume SHALL NOT be openable in the designer; the page
SHALL say what the run's status is instead.

#### Scenario: A saved resume renders in its stored template

- **WHEN** an owner opens a saved resume for which a template was stored
- **THEN** it is rendered in that template

#### Scenario: A resume with no stored template renders in the default

- **WHEN** an owner opens a saved resume that has never been designed
- **THEN** it is rendered in the catalog's default template

#### Scenario: The designer opens from the saved resume

- **WHEN** an owner opens a finished saved resume
- **THEN** a control leads to that resume's designer at its own address

#### Scenario: An unfinished run has nothing to design

- **WHEN** a run has no tailored result
- **THEN** the designer is not offered and the run's status is shown

#### Scenario: Edits are visible when the resume is reopened

- **WHEN** an owner edits and saves a resume, then reopens it later
- **THEN** the document shows the edited text

### Requirement: The library listing stays summary-only

Listing a candidate's resumes SHALL continue to return identifiers, roles, dates, status and
scores, and SHALL NOT return resume text, interview answers, or presentation edits. A resume's
full content — edited or not — SHALL be fetched only when its owner opens that one resume.

#### Scenario: The list carries no edits

- **WHEN** an owner lists their resumes
- **THEN** no listed item carries edit values or any other resume text
