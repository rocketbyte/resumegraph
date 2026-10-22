# job-applications — Delta

## ADDED Requirements

### Requirement: An application links to the resumes and letters made for it

An application SHALL hold links to resumes and cover letters in the owner's library, each with the
time it was linked, at most twenty, unique by document. Linking SHALL verify the owner owns the
document and SHALL NOT copy, move or change it. A document MAY be linked to several applications.
Linking and unlinking SHALL each write an activity entry. Application summaries SHALL carry the
links as identifiers only.

#### Scenario: Linking a resume

- **WHEN** the owner links one of their resumes to an application
- **THEN** the application lists the link and its log records it

#### Scenario: Another account's document cannot be linked

- **WHEN** the owner links a document id owned by another account
- **THEN** the request is refused as not found and nothing is linked

#### Scenario: One resume, two applications

- **WHEN** the owner links the same resume to two applications
- **THEN** both list it and the resume is unchanged

### Requirement: An application can be created from a tailored run

The owner SHALL be able to create an application from a tailored run. The server SHALL take the
role, company and posting text from the run, SHALL link the run and every cover letter of the run,
and SHALL default the stage to applied. When the run's posting names no company, the request SHALL
supply one and SHALL be refused without it; no placeholder company SHALL be stored. Creating from a
run that an application already links SHALL return that application and create nothing. A run with
no posting SHALL NOT seed an application.

#### Scenario: Tracking a tailored resume

- **WHEN** the owner creates an application from a tailored run for Acme
- **THEN** the application names the run's role and Acme, holds the run's posting, is in applied,
  and links the run and its letters

#### Scenario: Tracking twice returns the same application

- **WHEN** the owner creates an application from a run that an application already links
- **THEN** the existing application is returned and no second one exists

#### Scenario: A posting without a company

- **WHEN** the owner creates from a run whose posting names no company and supplies none
- **THEN** the request is refused and asks for a company

#### Scenario: A document from scratch

- **WHEN** the owner tries to create from a run with no posting
- **THEN** the request is refused

### Requirement: Tailored runs can be brought into the tracker in one request

The owner SHALL be able to create applications from up to fifty runs in one request with one stage
for all. Runs already linked, missing, foreign, without a posting, or without a company the request
supplies SHALL be skipped with their reason rather than failing the request.

#### Scenario: Importing a mix

- **WHEN** the owner imports five runs of which one is already tracked
- **THEN** four applications are created and the fifth run is reported as skipped because it is
  already tracked

### Requirement: The owner can see which applications each document belongs to

The API SHALL return, for the owner's non-archived applications, an index of every linked document
with the application's id, role, company and stage. The index SHALL carry no posting text, note or
document content.

#### Scenario: Reading the index

- **WHEN** the owner reads the document-link index
- **THEN** each entry names a document and the application it is linked to, with that application's
  role, company and stage only

### Requirement: Deleting a document unlinks it and deleting an application keeps documents

Deleting a resume or a cover letter SHALL remove its links from every application. Deleting an
application SHALL NOT delete any linked document. A link whose document no longer exists SHALL be
shown as deleted and SHALL be removed by the next link change on that application.

#### Scenario: Deleting a linked resume

- **WHEN** the owner deletes a resume linked to two applications
- **THEN** neither application links it afterwards

#### Scenario: Deleting an application

- **WHEN** the owner deletes an application that links a resume
- **THEN** the resume is still in the library

### Requirement: An application records which documents were sent

The owner SHALL be able to record a **submission** on an application: one of their finished
resumes, optionally one of their cover letters, the date they were sent, which SHALL NOT be in
the future, and optionally the salary they asked for, which SHALL be saved as the application's
asked amount in the same transaction. An ask in a currency or period different from the
application's existing compensation SHALL be refused. The server SHALL link the documents if they are not linked, SHALL move the application
to applied unless it is already in applied or a later stage, SHALL keep the resume's template and
language at that moment as labels, and SHALL write an activity entry in the same transaction.
Recording again SHALL replace the submission, and the owner SHALL be able to clear it without the
stage changing. The submission SHALL reference the documents by id only: nothing SHALL be rendered,
copied or stored. Deleting a document SHALL remove it from any submission that names it.

#### Scenario: Recording what was sent

- **WHEN** the owner records a submission on a saved application with its resume and letter
- **THEN** the application is in applied, links both, and its submission names them and the date

#### Scenario: Recording the ask

- **WHEN** the owner records a submission with an ask of €78,000 per year on an application whose
  posted range is in EUR per year
- **THEN** the application's asked amount is €78,000 per year

#### Scenario: Recording after the screening call

- **WHEN** the owner records a submission on an application already in screening
- **THEN** the stage stays screening and the submission is kept

#### Scenario: Nothing is stored but the reference

- **WHEN** a submission is recorded
- **THEN** no file is rendered or stored and the submission holds only ids, labels and dates
