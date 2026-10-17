# application-tracker — Delta

## ADDED Requirements

### Requirement: The application page has a Documents tab

The application page SHALL have a **Documents** tab listing the linked resumes and cover letters
with their name, a miniature, the match score where known and the date linked, each offering Open
and Unlink. The tab SHALL offer **Link a document**, a searchable picker over the non-archived
library. When no resume is linked, the tab SHALL offer **Tailor a resume for this job**. A link to a
deleted document SHALL be shown as deleted with Unlink. Board cards and list rows SHALL show that
an application has a linked resume or letter.

#### Scenario: Linking from the picker

- **WHEN** the owner chooses Link a document and picks a resume
- **THEN** it appears under the tab's resumes and the application's card shows a linked resume

#### Scenario: No resume yet

- **WHEN** an application with no linked resume opens its Documents tab
- **THEN** the tab offers to tailor a resume for this job

### Requirement: Tailoring starts from the application's posting

Choosing **Tailor a resume for this job** SHALL open the Tailor flow with the application's posting
in the job field, captioned as coming from that application and editable. The finished run SHALL be
linked to the application. An application with no posting SHALL lead the owner to paste it, on the
Posting tab or in the job field, before tailoring can start.

#### Scenario: Tailoring for a saved application

- **WHEN** the owner tailors from an application that has a posting
- **THEN** the job field holds that posting, and once the run is created the application links it

### Requirement: Resumes tailored before the tracker can be brought in

The Applications section SHALL offer, while the owner has finished tailored runs that no
application links, **Track resumes you have tailored**: a dialog listing those runs, selected by default,
with one stage for all (default Applied) and a company field on any run whose posting named none.
The empty state SHALL offer the same, and a dismissible banner SHALL offer it once per device on a
non-empty board.

#### Scenario: First visit with past work

- **WHEN** an owner with six untracked tailored resumes opens Applications for the first time
- **THEN** the empty state offers to track them, and confirming creates six applications in Applied

### Requirement: A posting from a tailored run is shown analysed

When an application links a tailored run whose posting it holds, the Posting tab SHALL show the
posting with the run's keyword marks and requirement outcomes, as the saved resume's posting view
does, and SHALL name the run it was analysed for.

#### Scenario: The analysed posting

- **WHEN** an application created from a tailored run opens its Posting tab
- **THEN** the posting's keywords are marked with the run's requirement outcomes

### Requirement: Mark as applied asks which documents were sent

The application page SHALL offer **Mark as applied** while the application is in Saved, opening a
dialog that chooses the resume (defaulting to the most recently linked), an optional cover letter,
the date (default today), and the salary asked for, with the currency and period prefilled from
the posted range. Moving a card to Applied on the board SHALL offer, without blocking
the move, to record what was sent, and an application past Saved with nothing recorded SHALL offer
it from the Documents tab. The Documents tab SHALL show the recorded documents in a **Sent**
section with the date, each opening the live document, and SHALL say when a sent document was
edited after it was recorded.

#### Scenario: Marking as applied

- **WHEN** the owner chooses Mark as applied, keeps the defaults and confirms
- **THEN** the application is in Applied and the Sent section names the resume and the date

#### Scenario: A resume edited after it was sent

- **WHEN** the owner edits a resume after recording it as sent
- **THEN** the Sent section says it was edited since it was sent
