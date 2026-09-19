## MODIFIED Requirements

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

#### Scenario: A résumé's Write letter opens the composer on it

- **WHEN** the user arrives from a résumé's Write letter action
- **THEN** the composer is open with that résumé chosen
