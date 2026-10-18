# cover-letter Specification

## Purpose

TBD - created by archiving change cover-letter-generation. Update Purpose after archive.

## Requirements

### Requirement: Cover letters are generated grounded only in a run's confirmed truth

The system SHALL generate a cover letter for an existing tailored-resume run using only that run's
source resume, the job, and the candidate's confirmed interview answers. It SHALL NOT introduce
experience, employers, skills, or claims absent from those sources, and anything it cannot ground
SHALL be reported as `still_missing` rather than written into the letter. The result SHALL be a
structured `CoverLetter` object defined in `@resumegraph/core`, not a free-text blob.

#### Scenario: Ungrounded claims are excluded, not invented

- **WHEN** a cover letter is generated and some desirable claim is not supported by the resume or
  the confirmed answers
- **THEN** that claim is listed in `still_missing` and does not appear in the letter body

#### Scenario: Output is a structured cover letter

- **WHEN** generation completes
- **THEN** the result is a structured `CoverLetter` (greeting, body paragraphs, closing, audit)
  typed from the shared schema

### Requirement: Generation is owner-scoped and metered in the same transaction

The cover-letter generation endpoint SHALL be scoped to the authenticated owner and SHALL reserve
usage quota in the **same transaction** that creates the letter, using the existing usage meter,
so the billable LLM call is never reachable un-metered. A caller SHALL only generate for a run they
own. When quota is exhausted, the request SHALL be rejected before any LLM call is made.

#### Scenario: Unauthenticated generation is rejected

- **WHEN** the generation endpoint is called without a valid identity
- **THEN** it responds 401 and makes no LLM call

#### Scenario: Generating for another user's run is refused

- **WHEN** an authenticated user requests generation for a run owned by a different user
- **THEN** the request is refused and no letter is generated

#### Scenario: Exhausted quota blocks before spend

- **WHEN** the caller has no remaining quota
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

The Cover letters section SHALL let the signed-in user generate a cover letter from one of their
tailored resumes, show streamed progress, present the resulting letter with a copy affordance, and
list previously generated letters with a guiding empty state when none exist.

#### Scenario: Generate from a tailored resume

- **WHEN** the user selects one of their tailored resumes and starts generation
- **THEN** the section streams progress and then shows the generated cover letter

#### Scenario: Generated letter can be copied

- **WHEN** a generated cover letter is shown
- **THEN** the user can copy it as text

#### Scenario: Empty state guides first generation

- **WHEN** the user has no cover letters yet
- **THEN** the section shows a guiding empty state leading to generating one from a resume
