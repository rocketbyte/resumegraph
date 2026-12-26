## ADDED Requirements

### Requirement: Rules follow recruiting practice

The knowledge base SHALL encode that a resume states what the candidate did and never what they lack, that the summary does not copy the bullets, that each skill is listed once and a certification only under certifications, and that a move to another field is named in the headline after the candidate's own title. The evidence for these rules SHALL be recorded with its sources and its limits in `docs/resume-practice.md`.

#### Scenario: A rule on limits

- **WHEN** the `content-sections` rules are read
- **THEN** one says that a limit or a missing skill is never written in the resume

#### Scenario: Sources disagree

- **WHEN** published advice differs on a rule, as it does on the headline's title
- **THEN** the evidence document says so and gives the reason for the choice
