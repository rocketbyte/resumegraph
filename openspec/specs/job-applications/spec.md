# job-applications Specification

## Purpose

TBD - created by archiving change job-applications-core. Update Purpose after archive.

## Requirements

### Requirement: An application records a job the candidate is pursuing

The system SHALL store, per account, **applications**: each names the role and the company
(both required) and MAY carry a location, a work mode, an employment type, a posting link, a
source, the posting text as the candidate pasted it, a deadline, an interest rating, up to ten tags,
and compensation. The schemas SHALL be defined once in `libs/core` and SHALL validate the API's
input and output.

A posting link SHALL be an `https` URL and SHALL be stored and returned, never fetched by the
server.

#### Scenario: Creating an application with the two required facts

- **WHEN** the owner creates an application with a role and a company only
- **THEN** it is stored in the `saved` stage with an empty tag list and is returned with an id and a
  version

#### Scenario: A missing company is refused

- **WHEN** an application is created without a company
- **THEN** the request is refused as invalid and nothing is stored

#### Scenario: A non-https posting link is refused

- **WHEN** an application is created with a `javascript:` or `http:` posting link
- **THEN** the request is refused as invalid

#### Scenario: The posting link is never fetched

- **WHEN** an application with a posting link is created or read
- **THEN** the server makes no request to that link

### Requirement: Compensation is recorded per application in its own currency

An application's compensation SHALL name a three-letter ISO 4217 currency and a pay period (year,
month or hour), and MAY record the posted range, the amount the candidate asked for, and an offer
(base, bonus, sign-on, equity as text, benefits as text). Amounts SHALL be non-negative whole
numbers. When both ends of the posted range are present, the minimum SHALL NOT exceed the maximum.

#### Scenario: A range with its ends reversed is refused

- **WHEN** compensation is saved with a posted minimum above the posted maximum
- **THEN** the request is refused as invalid

#### Scenario: Two applications in two currencies

- **WHEN** the owner records one application in USD per year and another in EUR per month
- **THEN** each keeps its own currency and period and neither is converted

### Requirement: An application moves through one fixed pipeline of stages

An application SHALL be in exactly one stage of `saved`, `applied`, `screening`, `interviewing`,
`offer`, `accepted`, `rejected`, `withdrawn` or `no_response`, the last three being **closed**
stages. The owner MAY move an application from any stage to any other.

Each change SHALL be applied by one shared rule in `libs/core`, and the server — not the client —
SHALL record it: it SHALL append the stage and its time to the application's stage history, SHALL
set the applied date the first time the application enters `applied` or any later pipeline stage,
SHALL set the closed date on entering a closed stage and clear it on leaving one, and SHALL write
an activity entry in the same transaction as the record.

A change MAY be dated in the past, but SHALL NOT be dated in the future or before the application
was created. Moving an application to the stage it is already in SHALL change nothing.

#### Scenario: Skipping straight to interviewing marks it applied

- **WHEN** an application in `saved` is moved to `interviewing`
- **THEN** its applied date is set, its history ends with `interviewing`, and the activity log
  records the change from `saved` to `interviewing`

#### Scenario: Closing and reopening

- **WHEN** an application is moved to `rejected` and later back to `interviewing`
- **THEN** the closed date is set by the first move and cleared by the second, and both moves are in
  the history

#### Scenario: Logging an earlier rejection

- **WHEN** a stage change is submitted dated three days ago
- **THEN** the history entry carries that date

#### Scenario: A future date is refused

- **WHEN** a stage change is submitted dated tomorrow
- **THEN** the request is refused as invalid and the stage is unchanged

#### Scenario: Moving to the current stage is a no-op

- **WHEN** an application in `applied` is moved to `applied`
- **THEN** no history entry and no activity entry is written

### Requirement: The stage history stays bounded without losing where it began

The stage history SHALL hold at most fifty entries. When a new entry would exceed the cap, the
oldest entry after the first SHALL be dropped, so the first entry is always kept.

#### Scenario: The fifty-first change

- **WHEN** an application with fifty history entries changes stage again
- **THEN** it still has fifty entries, the first is unchanged, and the newest is last

### Requirement: Edits never silently overwrite each other

Every response carrying an application SHALL include its version as a strong entity tag. An edit to
an application's details SHALL name the version it was made against in an `If-Match` header; an edit
without one SHALL be refused as requiring a precondition, and an edit whose version differs from the
stored one SHALL be refused as a failed precondition that reports the current version, and SHALL
change nothing. Every change to the application's details, stage or archived state SHALL
increment the version; notes SHALL NOT, so writing a note never invalidates an edit in progress. A
stage change SHALL NOT require a version.

#### Scenario: Two tabs edit the same application

- **WHEN** an edit is sent with `If-Match` naming version 4 after another edit already produced
  version 5
- **THEN** the second edit is refused as a failed precondition reporting version 5, and the stored
  record is the first edit's

#### Scenario: An edit without a precondition

- **WHEN** an edit is sent without an `If-Match` header
- **THEN** it is refused as requiring a precondition and nothing changes

#### Scenario: A drag does not fail because the title was edited

- **WHEN** a stage change arrives after an edit to the title
- **THEN** the stage change is applied

### Requirement: Each application keeps an activity log the owner can annotate

Each application SHALL have an activity log, ordered newest first and read in pages, holding every
stage change and the owner's **notes**. The owner SHALL be able to add a note, edit it, and delete
it; an edited note SHALL show that it was edited. A note SHALL hold at most 5,000 characters and an
application at most 500 notes. Later changes MAY add further kinds of entry.

#### Scenario: Adding a note

- **WHEN** the owner adds a note to an application
- **THEN** it is the newest entry in the log

#### Scenario: Editing a note marks it

- **WHEN** the owner edits a note
- **THEN** the entry shows the new text and that it was edited, and keeps its original time

#### Scenario: The log pages

- **WHEN** an application's log holds more entries than one page
- **THEN** the first page holds the newest entries and a cursor reads the next

### Requirement: Applications are owner-scoped, summary-only when listed, and bounded

Every application route SHALL resolve the owner from the authenticated identity and SHALL treat
another owner's application exactly as a missing one. A listing SHALL return summaries in pages,
newest activity first, with archived applications listed only on request; a summary SHALL NOT
include the posting text, compensation notes or offer benefits. A guest SHALL be
refused. An account SHALL hold at most 2,000 non-archived applications.

#### Scenario: Another account's application

- **WHEN** an authenticated user requests an application owned by someone else
- **THEN** the response is the same not-found response as for an id that does not exist

#### Scenario: The listing carries no posting text

- **WHEN** the owner lists applications
- **THEN** no summary carries posting text or any note

#### Scenario: Archived applications are listed apart

- **WHEN** the owner archives an application and lists without asking for archived ones
- **THEN** it is absent, and a listing asking for archived ones includes it

#### Scenario: A guest is refused

- **WHEN** a guest calls any application route
- **THEN** the request is refused and the guest is told sign-up is required

#### Scenario: The account cap

- **WHEN** an account with 2,000 non-archived applications creates another
- **THEN** the request is refused with a limit error and nothing is stored

### Requirement: Deleting an application deletes everything recorded under it

Deleting an application SHALL delete its activity log with it. Account deletion SHALL erase every
application and every activity entry of the account. The data export SHALL include every
application with its activity log. Both stores SHALL be declared in the data inventory before they
are written.

#### Scenario: Deleting one application

- **WHEN** the owner deletes an application
- **THEN** the application and every entry in its log are gone, and nothing else of the owner's is
  deleted

#### Scenario: Deleting the account

- **WHEN** an account is deleted
- **THEN** no application and no activity entry owned by it remains

#### Scenario: Exporting the account

- **WHEN** the owner exports their data
- **THEN** the export lists every application with its activity log

### Requirement: Application work is invisible to traces except as identifiers

Spans and failure reports produced by application routes SHALL carry only ids, stage values and
counts. They SHALL NOT carry a role, company, location, note, posting text, link or amount.

#### Scenario: A failed note save is reported

- **WHEN** saving a note fails and the failure is reported
- **THEN** the report names the application id and the process, and carries no note text

### Requirement: The tracker is free and records no people

Every application route SHALL be available on every plan, including the free plan, and SHALL NOT
draw on an allowance or check a plan. The application record SHALL have no field for a person —
no name, email address, phone number or profile link of a recruiter, interviewer, referrer or anyone
else — and its source SHALL be one of a fixed set of values, never free text.

#### Scenario: A free account tracks applications

- **WHEN** an account on the free plan with its allowance spent creates and moves applications
- **THEN** every request succeeds and no allowance is drawn

#### Scenario: A referral records no referrer

- **WHEN** the owner records an application as a referral
- **THEN** the source is `referral` and no other field about the referral exists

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
