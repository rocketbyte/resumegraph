# resume-library Specification

## Purpose

TBD - created by archiving change web-resume-workspace. Update Purpose after archive.

## Requirements

### Requirement: Resumes section lists the user's saved tailored resumes

The Resumes section SHALL list the signed-in user's tailored resumes, most recent first, showing
per entry a target role, a match-score indicator, a created date, and status. The list SHALL be
scoped to the caller and SHALL be sourced from summary data that does not include resume text or
interview answers.

The match-score indicator SHALL show the **post-tailoring** score for an entry whose run has
finished, and the pre-tailoring score for one that has not. An entry SHALL make clear which of the
two it is showing, so a finished resume and an in-flight one are not read as the same measurement.

Opening a saved resume SHALL present the same post-tailoring score the list showed for it.

#### Scenario: Saved resumes are listed newest first

- **WHEN** a signed-in user with prior runs opens the Resumes section
- **THEN** their tailored resumes are listed most recent first with role, match score, date, and
  status

#### Scenario: The list is summary-only

- **WHEN** the Resumes list renders
- **THEN** it uses summary fields only and does not display resume text or interview answers

#### Scenario: A finished resume shows its tailored score

- **WHEN** a listed entry's run has produced a tailored resume
- **THEN** the entry's match-score indicator shows the post-tailoring score

#### Scenario: An unfinished run shows the original score

- **WHEN** a listed entry's run has not produced a tailored resume
- **THEN** the entry's match-score indicator shows the pre-tailoring score

#### Scenario: The two are distinguishable

- **WHEN** an entry shows a match-score indicator
- **THEN** it is apparent whether the number measures the original resume or the tailored one

#### Scenario: The saved resume agrees with the list

- **WHEN** the user opens a finished resume from the list
- **THEN** the score shown is the same post-tailoring score the list showed for that entry

### Requirement: Opening a saved resume shows its review

Selecting an entry in the Resumes section SHALL open that run's review, fetching the full run for
that specific resume only.

#### Scenario: Selecting an entry opens its review

- **WHEN** the user selects a listed resume
- **THEN** the app opens that run's review, fetching that run's full detail

### Requirement: Resumes section offers starting a new tailoring

The Resumes section SHALL provide a clear action to start a new tailoring, and SHALL show a
guiding empty state when the user has no saved resumes yet.

#### Scenario: New tailoring can be started

- **WHEN** the user activates the start-new action
- **THEN** the tailoring workspace opens at the Upload step

#### Scenario: Empty state guides first-time users

- **WHEN** the user has no saved resumes
- **THEN** the section shows a guiding empty state that leads into a first tailoring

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

### Requirement: A saved resume opens in its template and can be edited

A saved résumé SHALL be shown in the template stored for it, or in the catalog's default template
when none has been stored.

The saved-résumé page SHALL offer a way into the **editor** for that résumé, named and addressed
consistently with it, at an address of its own.

The editor's address SHALL identify the run it edits, and MAY carry the template being previewed,
so that a chosen template survives a reload.

A run that has not produced a tailored résumé SHALL NOT be openable in the editor; the page SHALL
say what the run's status is instead.

#### Scenario: A saved resume renders in its stored template

- **WHEN** an owner opens a saved résumé for which a template was stored
- **THEN** it is rendered in that template

#### Scenario: A resume with no stored template renders in the default

- **WHEN** an owner opens a saved résumé that has never been edited
- **THEN** it is rendered in the catalog's default template

#### Scenario: The editor opens from the saved resume

- **WHEN** an owner opens a finished saved résumé
- **THEN** a control named for the editor leads to that résumé's editor

#### Scenario: An unfinished run has nothing to edit

- **WHEN** a run has no tailored result
- **THEN** the editor is not offered and the run's status is shown

#### Scenario: Edits are visible when the resume is reopened

- **WHEN** an owner edits and saves a résumé, then reopens it later
- **THEN** the document shows the edited text
