## ADDED Requirements

### Requirement: The candidate states where an answered experience happened

The system SHALL ask, for each interview question, which of the candidate's own roles the
answered experience happened at, and SHALL offer as choices only roles drawn from the record
the run is grounded in.

The system SHALL NOT infer the role from the answer's text, from the requirement, or from any
model output. It SHALL NOT pre-select a role.

The choices SHALL include, besides the candidate's roles, the honest alternatives: experience
gained outside employment, experience at a job the record does not yet hold, and experience
that belongs to no single role.

An answer MAY name more than one role.

#### Scenario: The roles offered are the candidate's own

- **WHEN** an interview question is presented for a run grounded in a record
- **THEN** the roles offered are exactly the distinct roles that record holds

#### Scenario: Nothing is chosen on the candidate's behalf

- **WHEN** an interview question is first presented
- **THEN** no role is selected, and the answer cannot be submitted until the candidate chooses

#### Scenario: Work that spanned two jobs

- **WHEN** the candidate names more than one role for one answer
- **THEN** the submitted answer carries every role they named

#### Scenario: Experience with no employer

- **WHEN** the candidate says the experience happened outside employment
- **THEN** the answer is submitted as attributed to no role, rather than to a role

#### Scenario: A candidate with no record is not asked an unanswerable question

- **WHEN** a run is grounded in no record, so no roles can be offered
- **THEN** the question is presented without the control, and the answer is submitted with no
  attribution

### Requirement: An answer may only become a bullet under a role the candidate named

Content derived from an interview answer SHALL appear as an experience bullet only under a
role that answer names. An answer that names no role SHALL NOT become an experience bullet
under any employer, though it MAY inform the summary or the skills.

The system SHALL NOT alter an employer, a title, or a date in order to make a placement fit.

#### Scenario: Placed where the candidate said

- **WHEN** an answer attributed to one role is worked into the resume
- **THEN** the bullet derived from it appears under that role and under no other

#### Scenario: An unplaced answer stays out of the experience section

- **WHEN** an answer attributed to no role is used
- **THEN** no experience entry gains a bullet derived from it

### Requirement: A misplacement is rejected rather than persisted

The writer SHALL declare, for each experience entry it drew an answer into, which answers it
used, naming them by identifiers that were in its input.

A declaration that the candidate's attribution does not support SHALL be rejected and
re-attempted within a bounded budget, and SHALL fail the run rather than being written when
that budget is exhausted.

The rejection message SHALL name only identifiers and the rule, never resume text, answer
text, or an employer.

#### Scenario: A bullet under an unnamed role goes back

- **WHEN** the writer declares an answer placed at a role the candidate did not name
- **THEN** the output is rejected and the writer is asked again

#### Scenario: The budget is bounded

- **WHEN** the writer repeats the same misplacement until the repair budget is spent
- **THEN** the run fails rather than persisting the misplacement

#### Scenario: The correction leaks nothing

- **WHEN** a rejection message is produced
- **THEN** it contains no employer name, no answer text, and no resume text

### Requirement: A role is addressed durably enough to survive the record changing

An attribution SHALL identify a role by an identifier derived from the role's own employer,
title and dates, normalized by the same rules the system uses to decide that two entries are
the same role.

An attribution SHALL NOT be stored as a position in the record.

When an attribution names a role the record no longer holds, the system SHALL treat that
answer as unplaced. It SHALL NOT resolve the attribution to a different role.

#### Scenario: A new job does not move an old answer

- **WHEN** a role is added to the record ahead of an already-attributed role
- **THEN** the existing attribution still identifies the same role

#### Scenario: An edited role leaves its answers unplaced, not misplaced

- **WHEN** a role an answer was attributed to is edited so the attribution no longer resolves
- **THEN** that answer is reported as unplaced rather than attributed to another role

### Requirement: The record can say which role a confirmed answer belongs to

An evidence entry on the career record SHALL be able to carry the attribution the candidate
gave, and the system SHALL be able to list the evidence placed at a given role and the
evidence that is unplaced.

Evidence carrying no attribution SHALL read as unplaced. The system SHALL NOT assign one to
it after the fact.

#### Scenario: Evidence is listed against the role it belongs to

- **WHEN** evidence attributed to a role is stored on the record
- **THEN** listing that role's evidence returns it

#### Scenario: Evidence nobody was asked about is unplaced, not assigned

- **WHEN** evidence carrying no attribution is stored on the record
- **THEN** it is reported as unplaced, and no role is inferred for it
