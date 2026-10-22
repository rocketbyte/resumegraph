# resume-library Specification

## Purpose

TBD - created by archiving change web-resume-workspace. Update Purpose after archive.

## Requirements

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

Listing a candidate's resumes SHALL continue to return identifiers, names, roles, dates, status and
scores, and SHALL NOT return resume text, interview answers, or presentation edits. A resume's
full content — edited or not — SHALL be fetched only when its owner opens that one resume.

A document's name is candidate-authored free text and is the only free-text field a listing
carries. It SHALL be length-bounded, SHALL be deleted with the document it titles, and SHALL NOT be
recorded in traces, span attributes, or error reports.

#### Scenario: The list carries no edits

- **WHEN** an owner lists their resumes
- **THEN** no listed item carries edit values or any other resume text

#### Scenario: A name is not telemetry

- **WHEN** a listing or a rename is traced
- **THEN** no span attribute or error report carries the document's name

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

### Requirement: Resumes section lists the user's saved documents

The Resumes section SHALL list the signed-in user's saved documents, most recent first, whether a
document was tailored to a posting or started from a blank page. Each entry SHALL show a title, a
created date, and status, and SHALL show a match-score indicator when the document has one. The
list SHALL be scoped to the caller and SHALL be sourced from summary data that does not include
resume text or interview answers.

An entry's title SHALL be the name the candidate gave the document. Where no name has been given,
the title SHALL be derived: the target role for a document tailored to a posting, and a title
carrying the document's creation date for one started from a blank page. A document SHALL NOT be
titled as tailored, generated, or written for a job when nothing tailored it.

A match-score indicator measures a document against a posting, so an entry for a document started
from a blank page SHALL NOT show one. Where an entry does show one, it SHALL show the
**post-tailoring** score for an entry whose run has finished, and the pre-tailoring score for one
that has not; an entry SHALL make clear which of the two it is showing, so a finished resume and an
in-flight one are not read as the same measurement.

Opening a saved resume SHALL present the same post-tailoring score the list showed for it.

#### Scenario: Saved documents are listed newest first

- **WHEN** a signed-in user with prior runs opens the Resumes section
- **THEN** their documents are listed most recent first with title, date, and status

#### Scenario: Documents of both origins appear in one list

- **WHEN** the user has both a document tailored to a posting and one started from a blank page
- **THEN** both are listed in the same list, ordered together by recency

#### Scenario: An unnamed tailored document is titled by its role

- **WHEN** a listed document has no name and was tailored to a posting
- **THEN** its title is the target role of that posting

#### Scenario: An unnamed from-scratch document is titled by its date

- **WHEN** a listed document has no name and was started from a blank page
- **THEN** its title carries the date the document was created
- **AND** it is not titled as a tailored or generated resume

#### Scenario: The list is summary-only

- **WHEN** the Resumes list renders
- **THEN** it uses summary fields only and does not display resume text or interview answers

#### Scenario: A finished resume shows its tailored score

- **WHEN** a listed entry's run has produced a tailored resume
- **THEN** the entry's match-score indicator shows the post-tailoring score

#### Scenario: An unfinished run shows the original score

- **WHEN** a listed entry's run has not produced a tailored resume
- **THEN** the entry's match-score indicator shows the pre-tailoring score

#### Scenario: A from-scratch document shows no score

- **WHEN** a listed entry was started from a blank page
- **THEN** the entry shows no match-score indicator

#### Scenario: The two are distinguishable

- **WHEN** an entry shows a match-score indicator
- **THEN** it is apparent whether the number measures the original resume or the tailored one

#### Scenario: The saved resume agrees with the list

- **WHEN** the user opens a finished resume from the list
- **THEN** the score shown is the same post-tailoring score the list showed for that entry

### Requirement: A document can be named and renamed by its owner

A candidate SHALL be able to give any of their documents a name, and to change it, from the
document's entry in the library and from the editor. Naming SHALL apply to documents of both
origins. Clearing a name SHALL return the document to its derived title. A name SHALL be rejected
when it exceeds the permitted length or carries control characters, and SHALL NOT consume any
usage allowance.

#### Scenario: Naming a document from the library

- **WHEN** the owner renames a document from its entry in the library
- **THEN** the entry shows the new name without the library being reloaded

#### Scenario: Naming a document from the editor

- **WHEN** the owner changes the document's title while editing it
- **THEN** the new name is stored for that document

#### Scenario: Clearing a name restores the derived title

- **WHEN** the owner clears a document's name
- **THEN** the document is titled by its role or its creation date as an unnamed document is

#### Scenario: Naming costs no allowance

- **WHEN** a document is named or renamed
- **THEN** no usage allowance is consumed and no model is called

### Requirement: The library filters by origin

The Resumes section SHALL offer filtering by origin — everything, tailored to a posting, or started
from a blank page. The filter SHALL default to including everything. The selected filter and any
search term SHALL both be reflected in the URL, so that reloading or sharing the address restores
the same view and setting one does not discard the other. An unrecognised filter value in the URL
SHALL fall back to including everything rather than showing an empty library.

The section SHALL NOT offer a status filter. Every entry states its own status, and a second
control in that row answers a question the library is not browsed by.

#### Scenario: Filtering to documents started from scratch

- **WHEN** the user filters the library by the from-scratch origin
- **THEN** only documents started from a blank page are listed

#### Scenario: A filtered library survives a reload

- **WHEN** the user filters the library and reloads the page
- **THEN** the same filter is still applied

#### Scenario: Filtering keeps the search term

- **WHEN** the user has searched the library and then presses a filter
- **THEN** both the search term and the filter apply

#### Scenario: An unrecognised filter degrades to everything

- **WHEN** the library is opened with a filter value that is not recognised
- **THEN** the full library is listed

### Requirement: Searching the library matches the title a candidate can see

A search term SHALL be matched against each document's displayed title — the name where one is
set, and the derived title where none is — and against the target role of a document tailored to a
posting. A document started from a blank page SHALL be reachable by search.

#### Scenario: Finding a named document

- **WHEN** the user searches for words in a name they gave a document
- **THEN** that document is listed

#### Scenario: A from-scratch document is reachable by search

- **WHEN** the user searches for a term matching the displayed title of a document started from a
  blank page
- **THEN** that document is listed
