# cover-letter Specification

## Purpose

TBD - created by archiving change cover-letter-generation. Update Purpose after archive.

## Requirements

### Requirement: Cover letters are generated grounded only in a run's confirmed truth

The system SHALL generate a cover letter either for an existing tailored-resume run, using only
that run's source resume, the job, and the candidate's confirmed interview answers, or for a pasted
job posting, using only the candidate's career profile as evidence. It SHALL NOT introduce
experience, employers, skills, or claims absent from those sources, and anything it cannot ground
SHALL be reported as `still_missing` rather than written into the letter.

Notes the candidate supplies (who to address, what to emphasize) SHALL steer the letter's
addressee and emphasis, and SHALL NOT be used as evidence for any claim.

The result SHALL be a structured `CoverLetter` object defined in `@cvgs/core`, not a free-text
blob.

#### Scenario: Ungrounded claims are excluded, not invented

- **WHEN** a cover letter is generated and some desirable claim is not supported by the evidence
- **THEN** that claim is listed in `still_missing` and does not appear in the letter body

#### Scenario: A note is direction, not evidence

- **WHEN** a note asks to emphasize experience the evidence does not contain
- **THEN** the letter does not claim that experience, and lists it in `still_missing`

#### Scenario: A letter from a posting is grounded in the career profile

- **WHEN** the candidate writes a letter from a pasted posting
- **THEN** its claims come only from their career profile, and a candidate with no career profile
  is refused before any allowance is reserved

#### Scenario: Output is a structured cover letter

- **WHEN** generation completes
- **THEN** the result is a structured `CoverLetter` (greeting, body paragraphs, closing, audit)
  typed from the shared schema

### Requirement: Generation is owner-scoped and metered in the same transaction

The cover-letter generation endpoint SHALL be scoped to the authenticated owner and SHALL reserve
usage quota in the **same transaction** that creates the letter, using the existing usage meter,
so the billable LLM call is never reachable un-metered. A caller SHALL only generate for a run they
own. When nothing covers the letter — the plan, the credit that paid for its resume, or a unit the
account still holds — the request SHALL be rejected before any LLM call is made.

#### Scenario: Unauthenticated generation is rejected

- **WHEN** the generation endpoint is called without a valid identity
- **THEN** it responds 401 and makes no LLM call

#### Scenario: Generating for another user's run is refused

- **WHEN** an authenticated user requests generation for a run owned by a different user
- **THEN** the request is refused and no letter is generated

#### Scenario: Exhausted quota blocks before spend

- **WHEN** nothing the caller holds covers the letter
- **THEN** the request is rejected before any LLM call and no letter is created

#### Scenario: Successful generation consumes quota atomically

- **WHEN** generation succeeds
- **THEN** the quota reservation and the created letter are committed together

### Requirement: Generation is streamed to the client

The generation endpoint SHALL stream progress to the client and deliver the final structured
`CoverLetter` as the terminal result, consistent with the resume writer's streaming.

#### Scenario: Progress then final letter

- **WHEN** generation runs
- **THEN** the client receives progress and then the final `CoverLetter`

### Requirement: Cover letters are stored owner-scoped and listable as summaries

Generated cover letters SHALL be persisted through a `CoverLetterStore`, scoped to the owner. The
list endpoint SHALL return **summaries only** — id, source run id, created date, and target role —
and SHALL NOT include the letter body or the underlying resume/answers; reading a specific letter
SHALL return its full content only to its owner.

#### Scenario: List returns summaries without the body

- **WHEN** an owner lists their cover letters
- **THEN** the response contains summaries only and no letter body

#### Scenario: A letter is readable only by its owner

- **WHEN** a user requests a cover letter owned by another user
- **THEN** the request is refused

### Requirement: Cover letters section generates from a resume and shows results

The Cover letters section SHALL be the library of the user's letters, led by an entry that opens a
composer. The composer SHALL show its steps and the current one, SHALL let the user start from one
of their tailored resumes (chosen from a list showing title, match and date) or from a pasted job
posting, SHALL offer optional notes, and SHALL show the resulting letter on a US Letter page in
business block format with a copy affordance. Opening a letter from the library SHALL show the
same page. A guiding empty state SHALL lead to the composer when there are no letters.

#### Scenario: Generate from a tailored resume

- **WHEN** the user chooses one of their tailored resumes in the composer and writes the letter
- **THEN** the composer shows that it is writing, then shows the letter on a page

#### Scenario: Generate from a job posting

- **WHEN** the user pastes a job posting in the composer and writes the letter
- **THEN** the letter is written for that posting and shown on a page

#### Scenario: Generated letter can be copied

- **WHEN** a letter is shown
- **THEN** the user can copy it as text

#### Scenario: Empty state guides first generation

- **WHEN** the user has no cover letters yet
- **THEN** the section shows a guiding empty state that opens the composer

#### Scenario: A resume's Write letter opens the composer on it

- **WHEN** the user arrives from a resume's Write letter action
- **THEN** the composer is open with that resume chosen

### Requirement: Cover letters can be archived, restored and deleted

A cover letter's menu SHALL offer to archive it, which hides it from the default list and changes
nothing else, and an archived letter's menu SHALL offer to restore it. The menu SHALL offer to
delete a letter after a confirmation, which removes the letter and nothing else. Both SHALL be
owner-scoped. A letter that is missing or belongs to another account SHALL receive the same
not-found answer.

#### Scenario: Archiving hides a letter

- **WHEN** the owner archives a cover letter
- **THEN** it leaves the default list and appears in the Archived view

#### Scenario: Deleting removes only the letter

- **WHEN** the owner confirms deleting a cover letter
- **THEN** the letter is gone, and the resume it was written from is unchanged

#### Scenario: Another account's letter cannot be changed

- **WHEN** a caller archives or deletes a letter they do not own
- **THEN** the request is refused as not found

### Requirement: The cover-letter list is laid out like the documents library

The cover-letter list SHALL offer the grid and list views with a remembered choice (a list above
eight letters when nothing is remembered), SHALL group letters under Today, This week, This month
and Earlier, and SHALL offer an Archived view from a more-views control, held in the address.

#### Scenario: Letters are grouped by date

- **WHEN** the owner has a letter from today and one from months ago
- **THEN** they appear under Today and Earlier

#### Scenario: The list view is remembered

- **WHEN** the owner switches the cover letters to the list view and returns later
- **THEN** they are shown as a list

### Requirement: A cover letter can be downloaded as a PDF

A stored cover letter SHALL be downloadable as a PDF of the page it is shown as. The file SHALL be
produced by the service that renders resumes, from the same component the letter view draws, so
that what is downloaded is what was shown.

The request SHALL be authenticated and owner-scoped: a letter that does not exist and a letter
belonging to another account SHALL be answered identically. It SHALL require the `template_export`
entitlement, checked on the server, and SHALL consume no allowance and make no model call. A
rendered file SHALL be stored private and owner-scoped with the same retention as a resume export,
and SHALL be returned over the authenticated request rather than through a signed URL.

The file SHALL be drawn in a supplied typeface, SHALL carry a real text layer, and SHALL carry the
letter's margins on every page. The date line SHALL NOT depend on where the file was rendered.

#### Scenario: An entitled owner downloads a letter

- **WHEN** the owner of a letter asks to download it
- **THEN** a PDF of that letter is returned
- **AND** asking a second time returns the stored file without rendering again

#### Scenario: A letter of another account

- **WHEN** an account asks to download a letter it does not own
- **THEN** the answer is "not found", the same as for a letter that does not exist

#### Scenario: A plan without exporting

- **WHEN** an account whose plan does not grant `template_export` asks to download a letter
- **THEN** the request is refused, naming the entitlement and the cheapest plan that grants it
- **AND** nothing is rendered

#### Scenario: A letter longer than one page

- **WHEN** a letter runs onto a second sheet
- **THEN** every sheet carries the letter's margins

### Requirement: A stored cover letter can be revised by its owner

The owner of a cover letter SHALL be able to revise it in place: the name it is signed with, the
date it is printed with, and its text. Revising SHALL NOT call a model, SHALL NOT consume any
allowance, and SHALL be repeatable without limit.

The revision SHALL be stored, so that the letter shown, the text copied and the file downloaded
are all the revised letter. The request SHALL be owner-scoped, answering identically for a letter
that does not exist and one belonging to another account, and SHALL be refused when what is sent
is not a letter.

A revision SHALL NOT be able to store a letter the page cannot draw: whatever the candidate does
not supply — the recipient, or a part they have emptied — SHALL be kept from the letter being
revised.

#### Scenario: Revising the text

- **WHEN** the owner edits the letter's wording and saves
- **THEN** the letter is stored as written and shown as stored
- **AND** no model call is made and no allowance is consumed

#### Scenario: Downloading after a revision

- **WHEN** a revised letter is downloaded
- **THEN** the file carries the revised text and the date that was set

#### Scenario: Another account's letter

- **WHEN** an account tries to revise a letter it does not own
- **THEN** the answer is "not found" and the letter is unchanged

#### Scenario: An emptied letter

- **WHEN** the owner saves with the body emptied
- **THEN** the letter keeps the text it had rather than being stored with none

### Requirement: A letter is linked where its resume is

A cover letter generated from a run SHALL be linked, once stored, to every application that links
that run; a failure to link SHALL be reported and SHALL NOT fail the letter. Deleting a letter SHALL
remove it from every application. A letter card linked to an application SHALL show the same
company-and-stage chip as a library card.

#### Scenario: Writing a letter for a tracked resume

- **WHEN** the owner writes a letter from a run linked to the Acme application
- **THEN** the Acme application links the letter

#### Scenario: Deleting a linked letter

- **WHEN** the owner deletes a letter linked to an application
- **THEN** the application no longer links it
