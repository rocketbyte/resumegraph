## MODIFIED Requirements

### Requirement: The candidate states where an answered experience happened

The system SHALL ask, for each interview question, which of the candidate's own roles the
answered experience happened at, and SHALL offer as choices only roles drawn from what the run is
grounded in: the career record when the candidate has one, and otherwise the roles the gap analysis
read in the resume the run was given.

The system SHALL NOT infer the role from the answer's text, from the requirement, or from any
model output other than the analysis's list of the resume's own roles. It SHALL NOT pre-select a
role.

The choices SHALL include, besides the candidate's roles, the honest alternatives: experience
gained outside employment, experience at a job the record does not yet hold, and experience
that belongs to no single role.

An answer MAY name more than one role.

#### Scenario: The roles offered are the candidate's own

- **WHEN** an interview question is presented for a run grounded in a record
- **THEN** the roles offered are exactly the distinct roles that record holds

#### Scenario: An uploaded resume's roles are offered when there is no record

- **WHEN** a candidate with no career record tailors an uploaded resume whose analysis listed its
  roles
- **THEN** the roles offered are the roles that resume holds

#### Scenario: Nothing is chosen on the candidate's behalf

- **WHEN** an interview question is first presented
- **THEN** no role is selected, and the answer cannot be submitted until the candidate chooses

#### Scenario: Work that spanned two jobs

- **WHEN** the candidate names more than one role for one answer
- **THEN** the submitted answer carries every role they named

#### Scenario: Experience with no employer

- **WHEN** the candidate says the experience happened outside employment
- **THEN** the answer is submitted as attributed to no role, rather than to a role

#### Scenario: A candidate with no roles to offer is not asked an unanswerable question

- **WHEN** a run has no record and its analysis listed no roles, so no roles can be offered
- **THEN** the question is presented without the control, and the answer is submitted with no
  attribution
