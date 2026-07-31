## MODIFIED Requirements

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
