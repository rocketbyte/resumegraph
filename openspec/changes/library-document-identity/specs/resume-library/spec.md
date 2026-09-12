# resume-library — Delta

## RENAMED Requirements

### Requirement: Resumes section lists the user's saved documents

- FROM: `### Requirement: Resumes section lists the user's saved tailored resumes`
- TO: `### Requirement: Resumes section lists the user's saved documents`

## MODIFIED Requirements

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

## ADDED Requirements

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
